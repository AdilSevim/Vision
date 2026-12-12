-- C12 (written by Claude while Codex is out of credit): customer <-> shop text messages.
-- Tables come from 0005; this adds the RPCs the app uses. Text only for now: voice and image
-- messages stay "Yakında." in the app. The app polls; no Realtime dependency.

create function vision_private.conversation_role(p_conversation uuid, p_user uuid)
returns text
language sql stable
set search_path = ''
as $$
  select case when c.user_id = p_user then 'customer'
              when b.owner_id = p_user then 'merchant' end
  from public.conversations c join public.businesses b on b.id = c.business_id
  where c.id = p_conversation;
$$;

-- Customer opens (or reopens) the thread with a shop. Demo shops have no owner to answer.
create function public.start_conversation(p_business_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_business public.businesses;
  v_id uuid;
begin
  select * into v_business from public.businesses b where b.id = p_business_id;
  if not found then
    raise exception 'Dükkân bulunamadı.' using errcode = '42501';
  end if;
  if v_business.is_synthetic or v_business.owner_id is null then
    raise exception 'Bu dükkân mesaj almıyor.' using errcode = '22023';
  end if;
  if v_business.owner_id = v_user then
    raise exception 'Kendi dükkânına mesaj yazamazsın.' using errcode = '22023';
  end if;
  insert into public.conversations(user_id, business_id)
  values (v_user, p_business_id)
  on conflict (user_id, business_id) do update set updated_at = public.conversations.updated_at
  returning id into v_id;
  return v_id;
end;
$$;

-- Both sides: customer sees shop names, merchant sees the customer's first name only.
create function public.get_my_conversations()
returns table (
  conversation_id uuid, title text, last_body text, last_at timestamptz, last_mine boolean,
  my_role text, is_synthetic boolean
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
begin
  return query
  select c.id,
    case when c.user_id = v_user then b.name
         else coalesce(nullif(split_part(btrim(p.full_name), ' ', 1), ''), 'Müşteri') end,
    m.body, coalesce(m.created_at, c.created_at), m.sender_id = v_user,
    case when c.user_id = v_user then 'customer' else 'merchant' end,
    c.is_synthetic or b.is_synthetic
  from public.conversations c
  join public.businesses b on b.id = c.business_id
  join public.profiles p on p.id = c.user_id
  left join lateral (
    select mm.body, mm.created_at, mm.sender_id from public.messages mm
    where mm.conversation_id = c.id order by mm.created_at desc, mm.id desc limit 1
  ) m on true
  where c.user_id = v_user or b.owner_id = v_user
  order by coalesce(m.created_at, c.created_at) desc
  limit 50;
end;
$$;

create function public.get_conversation_messages(p_conversation_id uuid)
returns table (message_id uuid, mine boolean, body text, created_at timestamptz)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
begin
  if vision_private.conversation_role(p_conversation_id, v_user) is null then
    raise exception 'Konuşma bulunamadı.' using errcode = '42501';
  end if;
  return query
  select * from (
    select m.id, m.sender_id = v_user, m.body, m.created_at
    from public.messages m
    where m.conversation_id = p_conversation_id and m.kind = 'text'
    order by m.created_at desc, m.id desc
    limit 200
  ) recent order by recent.created_at, recent.id;
end;
$$;

create function public.send_message(p_conversation_id uuid, p_body text)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_role text;
  v_conv public.conversations;
  v_to uuid;
  v_id uuid;
  v_now timestamptz;
begin
  v_role := vision_private.conversation_role(p_conversation_id, v_user);
  if v_role is null then
    raise exception 'Konuşma bulunamadı.' using errcode = '42501';
  end if;
  if p_body is null or btrim(p_body) = '' or char_length(p_body) > 1000 then
    raise exception 'Mesaj 1–1000 karakter olmalı.' using errcode = '22023';
  end if;

  -- 60 messages per user per hour is plenty for shop questions and blocks floods.
  perform pg_advisory_xact_lock(173732, hashtext(v_user::text));
  v_now := clock_timestamp();
  if (select count(*) from public.messages m
      where m.sender_id = v_user and m.created_at > v_now - interval '1 hour') >= 60 then
    raise exception 'Çok fazla mesaj. Biraz sonra tekrar dene.' using errcode = '54000';
  end if;

  select * into strict v_conv from public.conversations c where c.id = p_conversation_id;
  insert into public.messages(conversation_id, sender_id, kind, body, is_synthetic, created_at)
  values (p_conversation_id, v_user, 'text', btrim(p_body), v_conv.is_synthetic, v_now)
  returning id into v_id;
  update public.conversations c set updated_at = v_now where c.id = p_conversation_id;

  v_to := case when v_role = 'customer'
    then (select b.owner_id from public.businesses b where b.id = v_conv.business_id)
    else v_conv.user_id end;
  if v_to is not null then
    insert into public.notifications(user_id, kind, payload, is_synthetic)
    values (v_to, 'message', jsonb_build_object('conversation_id', p_conversation_id, 'message_id', v_id),
      v_conv.is_synthetic);
  end if;
  return v_id;
end;
$$;

revoke execute on function vision_private.conversation_role(uuid, uuid) from public, anon, authenticated;
revoke execute on function
  public.start_conversation(uuid), public.get_my_conversations(),
  public.get_conversation_messages(uuid), public.send_message(uuid, text)
from public, anon, authenticated;
grant execute on function
  public.start_conversation(uuid), public.get_my_conversations(),
  public.get_conversation_messages(uuid), public.send_message(uuid, text)
to authenticated;
