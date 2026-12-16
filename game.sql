create table public.recess_matches(
 id uuid primary key, host uuid not null, guest uuid,
 players jsonb not null, shots jsonb default '[]', round_no int default 0,
 votes int default 0, expires timestamptz default now()+interval '24 hours'
);
alter table public.recess_matches enable row level security;
revoke all on public.recess_matches from anon,authenticated;
create function public.recess_play(room uuid, ticket uuid, action text, data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.recess_matches; seat int; profile jsonb; n int;
begin
 if ticket is null or room is null or ticket=room then raise exception 'Missing player ID'; end if;
 if action in ('host','join') then
  if (data->>'skin')::int not between 0 and 5 or coalesce(length(data->>'name'),0) not between 1 and 16 or data->>'skin' is null then raise exception 'Check your player name and disc'; end if;
  profile=jsonb_build_object('name',data->>'name','skin',(data->>'skin')::int);
 end if;
 if action='host' then
  delete from public.recess_matches where expires<now();
  insert into public.recess_matches(id,host,players) values(room,ticket,jsonb_build_array(profile)) on conflict do nothing;
 end if;
 select * into m from public.recess_matches where id=room and expires>now() for update;
 if not found then raise exception 'Invite expired or invalid'; end if;
 if action='join' and m.guest is null and m.host<>ticket then
  update public.recess_matches set guest=ticket,players=players||profile where id=room returning * into m;
 end if;
 seat=case when ticket=m.host then 0 when ticket=m.guest then 1 else -1 end;
 if seat=-1 then raise exception 'This match already has two players'; end if;
 n=jsonb_array_length(m.shots);
 if action='shot' and m.guest is not null and (data->>'round')::int=m.round_no and (data->>'index')::int=n and (n+m.round_no)%2=seat then
  if (data->>'piece')::int between 1+5*seat and 5+5*seat and abs((data->>'x')::int)<=5000 and abs((data->>'y')::int)<=5000 then
   update public.recess_matches set shots=shots||jsonb_build_array(jsonb_build_array((data->>'piece')::int,(data->>'x')::int,(data->>'y')::int)) where id=room returning * into m;
  end if;
 elsif action='again' and (data->>'round')::int=m.round_no then
  m.votes=m.votes | (1<<seat);
  if m.votes=3 then m.round_no=m.round_no+1; m.shots='[]'; m.votes=0; end if;
  update public.recess_matches set votes=m.votes,round_no=m.round_no,shots=m.shots where id=room;
 end if;
 return jsonb_build_object('seat',seat,'players',m.players,'round',m.round_no,'votes',m.votes,'shots',m.shots);
end $$;
revoke all on function public.recess_play(uuid,uuid,text,jsonb) from public;
grant execute on function public.recess_play(uuid,uuid,text,jsonb) to anon;
