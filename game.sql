create table public.recess_matches(
 id uuid primary key, host uuid not null, guest uuid,
 players jsonb not null, shots jsonb default '[]', round_no int default 0,
 votes int default 0, expires timestamptz default now()+interval '24 hours'
);
alter table public.recess_matches enable row level security;
revoke all on public.recess_matches from anon,authenticated;
alter table public.recess_matches add column if not exists history jsonb default '[]',
 add column if not exists reaction jsonb;
alter table public.recess_matches
 add column if not exists active_seat int,
 add column if not exists keeper_dive int,
 add column if not exists picks jsonb default '[]',
 add column if not exists shapes jsonb default '{}',
 add column if not exists started timestamptz,
 add column if not exists last_move timestamptz;
create table if not exists public.recess_records(
 owner_key uuid not null, game_id text not null, result jsonb not null,
 created_at timestamptz default now(),primary key(owner_key,game_id)
);
alter table public.recess_records enable row level security;
revoke all on public.recess_records from public, anon, authenticated;
create or replace function public.recess_record(owner_token uuid, entry jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if owner_token is null then raise exception 'Missing key'; end if;
 if entry is not null then
  if length(entry::text)>2048 or length(entry->>'id')>100 then raise exception 'Invalid record'; end if;
  insert into public.recess_records(owner_key,game_id,result) values(owner_token,entry->>'id',entry) on conflict do nothing;
  return 'true'::jsonb;
 end if;
 return coalesce((select jsonb_agg(result order by created_at) from public.recess_records where owner_key=owner_token),'[]'::jsonb);
end $$;
revoke all on function public.recess_record(uuid,jsonb) from public;
grant execute on function public.recess_record(uuid,jsonb) to anon;

create or replace function public.recess_play(room uuid, ticket uuid, action text, data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.recess_matches; seat int; profile jsonb; size_n int; n int; drafting boolean; pick int; clock_s int;
begin
 if ticket is null or room is null or ticket=room then raise exception 'Missing player ID'; end if;
 if action in ('host','join') then
  if (data->>'skin')::int not between 0 and 16 or coalesce(length(data->>'name'),0) not between 1 and 16 or data->>'skin' is null then raise exception 'Check your player name and disc'; end if;
  profile=jsonb_build_object('name',data->>'name','skin',(data->>'skin')::int);
  profile=profile||jsonb_build_object('arena',least(5,greatest(0,(data->>'arena')::int)),
   'series',case when data->>'series' in ('3','5','7','cup') then data->>'series' else '1' end,
   'rules',case when action='host' and data ? 'rules' then jsonb_build_object(
     'mode',case when data#>>'{rules,mode}' in ('Penalties','Chaos','Elimination','Draft','Mystery','Power-ups','Golden Goal','Bank Shots','Comeback','Crossbar','Snooker','Survival') then data#>>'{rules,mode}' else 'Classic' end,
     'pass',data#>>'{rules,pass}'='true','fouls',data#>>'{rules,fouls}'='true',
     'dive',data#>>'{rules,dive}'='true' and data#>>'{rules,mode}'='Penalties',
     'spin',data#>>'{rules,spin}'='true','roles',data#>>'{rules,roles}'='true',
     'tactics',data#>>'{rules,tactics}'='true','hardcore',data#>>'{rules,hardcore}'='true',
     'clock',least(30,greatest(0,(data#>>'{rules,clock}')::int)),
     'minutes',least(10,greatest(0,(data#>>'{rules,minutes}')::int)),
     'seed',floor(random()*100000)::int,
     'keepers',data#>>'{rules,keepers}'='true',
     'target',least(7,greatest(1,(data#>>'{rules,target}')::int)),
     'width',least(85,greatest(50,(data#>>'{rules,width}')::int)),
     'power',least(8,greatest(4,(data#>>'{rules,power}')::int)),
     'friction',least(0.995,greatest(0.99,(data#>>'{rules,friction}')::numeric)),
     'guide',least(200,greatest(0,(data#>>'{rules,guide}')::int))) end,
   'design',jsonb_build_object(
     'color',case when data#>>'{design,color}' ~ '^#[0-9a-fA-F]{6}$' then data#>>'{design,color}' else '#55ffff' end,
     'pattern',least(3,greatest(0,(data#>>'{design,pattern}')::int)),
     'symbol',least(5,greatest(0,(data#>>'{design,symbol}')::int)),
     'effect',least(3,greatest(0,(data#>>'{design,effect}')::int)),
     'speed',least(3,greatest(1,(data#>>'{design,speed}')::int))),
   'tags',case when action='host' and jsonb_typeof(data->'tags')='array' and data#>>'{tags,3}' is not null then
     jsonb_build_array(left(data#>>'{tags,0}',16),left(data#>>'{tags,1}',24),left(data#>>'{tags,2}',16),left(data#>>'{tags,3}',24)) end,
   'crest',case when length(data->>'crest')<12000 and left(data->>'crest',23)='data:image/jpeg;base64,' then data->>'crest' end,
   'badge',upper(left(data->>'badge',2)),
   'color',case when data->>'color' ~ '^#[0-9a-fA-F]{6}$' then data->>'color' end);
  if data ? 'layout' then
   size_n=jsonb_array_length(data->'layout');
   if jsonb_typeof(data->'layout') <> 'array' or size_n not in (5,11) then raise exception 'Choose five or eleven discs'; end if;
   if exists (
    with points as (
     select ord, pt, (pt->>0)::int x, (pt->>1)::int y
     from jsonb_array_elements(data->'layout') with ordinality as a(pt,ord)
    )
    select from points p where jsonb_typeof(pt)<>'array' or jsonb_array_length(pt)<>2
     or jsonb_typeof(pt->0)<>'number' or jsonb_typeof(pt->1)<>'number'
     or x not between 64 and 410 or y not between 48 and 452
     or exists(select from points q where q.ord<p.ord and (p.x-q.x)^2+(p.y-q.y)^2<(case when size_n=11 then 1156 else 2304 end))
   ) then raise exception 'Invalid formation'; end if;
   profile=profile||jsonb_build_object('layout',data->'layout');
  end if;
 end if;
 if action='host' then
  delete from public.recess_matches where expires<now();
  insert into public.recess_matches(id,host,players,expires) values(room,ticket,jsonb_build_array(profile),now()+case when profile->>'series'='cup' then interval '7 days' else interval '24 hours' end) on conflict do nothing;
 end if;
 select * into m from public.recess_matches where id=room and expires>now() for update;
 if not found then raise exception 'Invite expired or invalid'; end if;
 size_n=coalesce(jsonb_array_length(m.players->0->'layout'),5);
 if action='join' and m.guest is null and m.host<>ticket then
  if coalesce(jsonb_array_length(profile->'layout'),5)<>size_n then raise exception 'Use the complete invite link'; end if;
  update public.recess_matches set guest=ticket,started=now(),last_move=now(),players=players||profile where id=room returning * into m;
 end if;
 seat=case when ticket=m.host then 0 when ticket=m.guest then 1 else -1 end;
 if seat=-1 then raise exception 'This match already has two players'; end if;
 n=jsonb_array_length(m.shots);
 m.active_seat=coalesce(m.active_seat,(n+m.round_no)%2);
 drafting=coalesce(m.players#>>'{0,rules,mode}'='Draft',false) and jsonb_array_length(m.picks)<size_n*2;
 clock_s=coalesce((m.players#>>'{0,rules,clock}')::int,0);
 if action='pick' and drafting and m.guest is not null and jsonb_array_length(m.picks)%2=seat and (data->>'round')::int=m.round_no then
  pick=(data->>'pick')::int;
  if pick between 0 and size_n*2+3 and not (m.picks @> jsonb_build_array(pick)) then
   update public.recess_matches set picks=picks||jsonb_build_array(pick),started=now(),last_move=now() where id=room returning * into m;
  end if;
 elsif action='dive' and seat<>m.active_seat and m.keeper_dive is null and m.players#>>'{0,rules,dive}'='true' and (data->>'index')::int=n and (data->>'round')::int=m.round_no then
  update public.recess_matches set keeper_dive=least(30,greatest(-30,(data->>'choice')::int)),last_move=now() where id=room returning * into m;
 elsif action='shape' and (data->>'index')::int=n and n>0 and (data->>'round')::int=m.round_no and (data->>'preset')::int between 0 and 4 and m.players#>>'{0,rules,tactics}'='true' then
  update public.recess_matches set shapes=jsonb_set(shapes,array[n::text],jsonb_build_array(seat,(data->>'preset')::int)) where id=room returning * into m;
 elsif action in ('timeout','shot') and not drafting and clock_s>0 and now()>=m.last_move+make_interval(secs=>clock_s+case when n>0 then 4 else 0 end) and (data->>'index')::int=n and (data->>'round')::int=m.round_no then
  update public.recess_matches set active_seat=1-m.active_seat,keeper_dive=null,shots=shots||'[[0,0,0,0]]'::jsonb,last_move=now() where id=room returning * into m;
 elsif action='shot' and not drafting and m.guest is not null and (data->>'round')::int=m.round_no and (data->>'index')::int=n and m.active_seat=seat and (m.players#>>'{0,rules,dive}' is distinct from 'true' or m.keeper_dive is not null) then
  if (coalesce(m.players#>>'{0,rules,mode}','Classic')<>'Penalties' or (data->>'piece')::int=1+seat*size_n)
   and (data->>'piece')::int between 1+size_n*seat and size_n+size_n*seat and abs((data->>'x')::int)<=5000 and abs((data->>'y')::int)<=5000 then
   update public.recess_matches set last_move=now(),keeper_dive=null,active_seat=case when m.players#>>'{0,rules,pass}'='true' and data->>'bonus'='true' then seat else 1-seat end,
   shots=shots||jsonb_build_array(jsonb_build_array((data->>'piece')::int,(data->>'x')::int,(data->>'y')::int,least(100,greatest(-100,coalesce((data->>'spin')::int,0))),null,coalesce(m.keeper_dive,0))) where id=room returning * into m;
  end if;
 elsif action='react' then
  update public.recess_matches set reaction=jsonb_build_object('seat',seat,'id',clock_timestamp(),'text',left(data->>'text',24)) where id=room returning * into m;
 elsif action='again' and (data->>'round')::int=m.round_no then
  m.votes=m.votes | (1<<seat);
  if m.votes=3 then
   update public.recess_matches set active_seat=null,keeper_dive=null,started=now(),last_move=now(),picks='[]',shapes='{}' where id=room returning * into m;
   m.history=m.history||jsonb_build_array(case when data->>'winner'='1' then 1 else 0 end);
   m.round_no=m.round_no+1; m.shots='[]'; m.votes=0; end if;
  update public.recess_matches set history=m.history,votes=m.votes,round_no=m.round_no,shots=m.shots where id=room;
 end if;
 return jsonb_build_object('defended',m.keeper_dive is not null,'now',now(),'started',m.started,'last',m.last_move,'picks',m.picks,'shapes',m.shapes,'history',m.history,'reaction',m.reaction,'seat',seat,'players',m.players,'round',m.round_no,'votes',m.votes,'shots',m.shots);
end $$;
revoke all on function public.recess_play(uuid,uuid,text,jsonb) from public;
grant execute on function public.recess_play(uuid,uuid,text,jsonb) to anon;
