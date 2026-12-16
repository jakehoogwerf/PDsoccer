create table public.recess_matches(
 id uuid primary key, host uuid not null, guest uuid,
 players jsonb not null, shots jsonb default '[]', round_no int default 0,
 votes int default 0, expires timestamptz default now()+interval '24 hours'
);
alter table public.recess_matches enable row level security;
revoke all on public.recess_matches from anon,authenticated;
alter table public.recess_matches add column if not exists history jsonb default '[]',
 add column if not exists reaction jsonb;
create or replace function public.recess_play(room uuid, ticket uuid, action text, data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.recess_matches; seat int; profile jsonb; size_n int; n int;
begin
 if ticket is null or room is null or ticket=room then raise exception 'Missing player ID'; end if;
 if action in ('host','join') then
  if (data->>'skin')::int not between 0 and 16 or coalesce(length(data->>'name'),0) not between 1 and 16 or data->>'skin' is null then raise exception 'Check your player name and disc'; end if;
  profile=jsonb_build_object('name',data->>'name','skin',(data->>'skin')::int);
  profile=profile||jsonb_build_object('arena',least(5,greatest(0,(data->>'arena')::int)),
   'series',case when data->>'series' in ('3','5','7','cup') then data->>'series' else '1' end,
   'rules',case when action='host' and data ? 'rules' then jsonb_build_object(
     'mode',case when data#>>'{rules,mode}' in ('Penalties','Chaos','Elimination') then data#>>'{rules,mode}' else 'Classic' end,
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
  update public.recess_matches set guest=ticket,players=players||profile where id=room returning * into m;
 end if;
 seat=case when ticket=m.host then 0 when ticket=m.guest then 1 else -1 end;
 if seat=-1 then raise exception 'This match already has two players'; end if;
 n=jsonb_array_length(m.shots);
 if action='shot' and m.guest is not null and (data->>'round')::int=m.round_no and (data->>'index')::int=n and (n+m.round_no)%2=seat then
  if (coalesce(m.players#>>'{0,rules,mode}','Classic')<>'Penalties' or (data->>'piece')::int=1+seat*size_n)
   and (data->>'piece')::int between 1+size_n*seat and size_n+size_n*seat and abs((data->>'x')::int)<=5000 and abs((data->>'y')::int)<=5000 then
   update public.recess_matches set shots=shots||jsonb_build_array(jsonb_build_array((data->>'piece')::int,(data->>'x')::int,(data->>'y')::int)) where id=room returning * into m;
  end if;
 elsif action='react' then
  update public.recess_matches set reaction=jsonb_build_object('seat',seat,'id',clock_timestamp(),'text',left(data->>'text',24)) where id=room returning * into m;
 elsif action='again' and (data->>'round')::int=m.round_no then
  m.votes=m.votes | (1<<seat);
  if m.votes=3 then
   m.history=m.history||jsonb_build_array(case when data->>'winner'='1' then 1 else 0 end);
   m.round_no=m.round_no+1; m.shots='[]'; m.votes=0; end if;
  update public.recess_matches set history=m.history,votes=m.votes,round_no=m.round_no,shots=m.shots where id=room;
 end if;
 return jsonb_build_object('history',m.history,'reaction',m.reaction,'seat',seat,'players',m.players,'round',m.round_no,'votes',m.votes,'shots',m.shots);
end $$;
revoke all on function public.recess_play(uuid,uuid,text,jsonb) from public;
grant execute on function public.recess_play(uuid,uuid,text,jsonb) to anon;
