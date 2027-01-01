-- Studio Burimi · stili nga Asistenti, arsyeja e anulimit, vonesa e berberit dhe kujtesa pas 3 javësh
--
--   * stili që klienti zgjodhi te Asistenti ruhet me terminin dhe e sheh berberi;
--   * pas anulimit klienti mund të tregojë arsyen (opsionale), stafi e sheh te termini;
--   * berberi prek "Po vonohem": klienti merr njoftim me orën e re të pritshme. Ora e terminit nuk ndryshon;
--   * 3 javë pas vizitës së fundit vjen një kujtesë, vetëm te klientët që e kanë ndezur vetë te Cilësimet.
--
-- Ekzekutohet pas 20261226120000. Mund të ekzekutohet edhe dy herë pa dëm.

begin;

alter table public.terminet
  add column if not exists stili_emri text check (char_length(stili_emri) <= 80),
  add column if not exists stili_kerkesa text check (char_length(stili_kerkesa) <= 400),
  add column if not exists arsyeja_e_anulimit text
    check (arsyeja_e_anulimit in ('ora', 'dicka', 'dite_tjeter', 'tjeter')),
  add column if not exists vonesa_min smallint check (vonesa_min between 5 and 60),
  -- Ora për të cilën u njoftua vonesa: kur termini zhvendoset, vonesa e vjetër s'vlen më.
  add column if not exists vonesa_per timestamptz;

alter table public.profilet
  add column if not exists kujtesa_rifreskimit boolean not null default false;

alter table public.kujtesat_e_derguara drop constraint if exists kujtesat_e_derguara_lloji_check;
alter table public.kujtesat_e_derguara add constraint kujtesat_e_derguara_lloji_check
  check (lloji in ('24_ore', '2_ore', 'vleresimi', 'rifreskimi'));

-- Vetëm për funksionet e serverit: dërgon një njoftim në të gjithë telefonat e përdoruesit.
create or replace function public.dergo_push(
  p_perdoruesi uuid, p_titulli text, p_teksti text, p_url text, p_ttl integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tokeni text;
  v_derguar integer := 0;
begin
  for v_tokeni in
    select n.tokeni from public.tokenat_e_njoftimeve n where n.perdoruesi_id = p_perdoruesi
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := jsonb_build_object(
        'to', v_tokeni,
        'title', p_titulli,
        'body', p_teksti,
        'sound', 'default',
        'priority', 'high',
        'channelId', 'terminet',
        'ttl', p_ttl,
        'data', jsonb_build_object('url', p_url)
      ),
      headers := '{"Accept": "application/json", "Content-Type": "application/json"}'::jsonb
    );
    v_derguar := v_derguar + 1;
  end loop;
  return v_derguar;
end;
$$;

-- Stili nga Asistenti, pas rezervimit; `null` e heq.
create or replace function public.vendos_stilin(p_termini_id uuid, p_emri text, p_kerkesa text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.terminet
  set stili_emri = nullif(left(trim(p_emri), 80), ''),
      stili_kerkesa = nullif(left(trim(p_kerkesa), 400), '')
  where id = p_termini_id
    and klienti_id = (select auth.uid())
    and statusi in ('ne_pritje', 'konfirmuar');
  if not found then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
end;
$$;

-- Arsyeja vlen për gjithë vizitën (shërbimet e rezervuara bashkë).
create or replace function public.vendos_arsyen_e_anulimit(p_termini_id uuid, p_arsyeja text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.terminet
  set arsyeja_e_anulimit = p_arsyeja
  where id = any (public.idte_e_vizites(p_termini_id))
    and klienti_id = (select auth.uid())
    and statusi = 'anuluar';
  if not found then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
end;
$$;

-- Stafi njofton vonesën; 0 e heq. Kthen 'derguar', 'pa_njoftime' (klienti s'i ka ndezur) ose 'njejte'.
create or replace function public.njofto_vonesen(p_termini_id uuid, p_minuta integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_termini public.terminet%rowtype;
  v_idte uuid[];
  v_fillimi timestamptz;
  v_para integer;
  v_zona text;
  v_en boolean;
  v_ora text;
begin
  select * into v_termini from public.terminet where id = p_termini_id for update;
  if not found or not public.eshte_anetar(v_termini.lokali_id) then
    raise exception 'Nuk ke leje për këtë termin' using errcode = '42501';
  end if;
  if p_minuta is null or p_minuta not in (0, 10, 15, 20, 30) then
    raise exception 'Vonesë e pavlefshme' using errcode = '22023';
  end if;

  select array_agg(t.id), min(t.fillon_me) into v_idte, v_fillimi
  from public.terminet t
  where t.id = any (public.idte_e_vizites(p_termini_id)) and t.statusi in ('ne_pritje', 'konfirmuar');

  -- Vetëm për terminet e afërta: më herët zhvendoset ora, më vonë klienti është tashmë në karrige.
  if v_idte is null or v_fillimi > now() + interval '12 hours' or v_fillimi < now() - interval '30 minutes' then
    raise exception 'Termini nuk mund të ndryshohet' using errcode = 'TT003';
  end if;

  select coalesce(max(t.vonesa_min) filter (where t.vonesa_per = v_fillimi), 0) into v_para
  from public.terminet t where t.id = any (v_idte);
  if v_para = p_minuta then
    return 'njejte';
  end if;

  update public.terminet
  set vonesa_min = nullif(p_minuta, 0),
      vonesa_per = case when p_minuta = 0 then null else v_fillimi end
  where id = any (v_idte);

  if v_termini.klienti_id is null then
    return 'pa_njoftime';
  end if;

  select l.zona_kohore into v_zona from public.lokalet l where l.id = v_termini.lokali_id;
  select coalesce(k.gjuha = 'en', false) into v_en from public.profilet k where k.id = v_termini.klienti_id;
  v_ora := to_char((v_fillimi + make_interval(mins => p_minuta)) at time zone v_zona, 'HH24:MI');

  return case when public.dergo_push(
    v_termini.klienti_id,
    case
      when p_minuta = 0 and v_en then 'Back on time'
      when p_minuta = 0 then 'Pa vonesë'
      when v_en then p_minuta || ' minute delay'
      else 'Vonesë ' || p_minuta || ' minuta'
    end,
    case
      when p_minuta = 0 and v_en then 'Your appointment starts at ' || v_ora || ' as planned.'
      when p_minuta = 0 then 'Termini yt fillon në ' || v_ora || ', siç ishte caktuar.'
      when v_en then 'Your appointment should start at ' || v_ora || '. Thank you for your patience.'
      else 'Termini yt pritet të fillojë në ' || v_ora || '. Faleminderit për mirëkuptimin.'
    end,
    '/terminet-e-mia',
    3600
  ) > 0 then 'derguar' else 'pa_njoftime' end;
end;
$$;

-- "Koha për një rifreskim?": një herë për vizitë, vetëm kur klienti s'ka rezervuar më pas dhe vetëm ditën.
create or replace function public.dergo_kujtesat_e_rifreskimit()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_berberi text;
  v_derguar integer := 0;
begin
  for v in
    with e_fundit as (
      select distinct on (t.klienti_id) t.*
      from public.terminet t
      join public.profilet k on k.id = t.klienti_id and k.kujtesa_rifreskimit
      where t.statusi in ('ne_pritje', 'konfirmuar', 'perfunduar')
      order by t.klienti_id, t.fillon_me desc
    )
    select
      f.id, f.klienti_id, f.berberi_id, f.fillon_me,
      split_part(b.emri, ' ', 1) as berberi,
      coalesce(k.gjuha = 'en', false) as en,
      exists (
        select 1 from public.anetaret_e_lokalit a
        where a.lokali_id = f.lokali_id and a.profili_id = f.berberi_id and a.aktiv
      ) as punon,
      (
        select string_agg(s.id::text, ',' order by x.fillon_me)
        from public.terminet x join public.sherbimet s on s.id = x.sherbimi_id
        where x.id = any (public.idte_e_vizites(f.id)) and s.aktiv
      ) as sherbimet,
      (
        select bool_or(s.emri ilike 'qethj%')
        from public.terminet x join public.sherbimet s on s.id = x.sherbimi_id
        where x.id = any (public.idte_e_vizites(f.id))
      ) as qethje
    from e_fundit f
    join public.lokalet l on l.id = f.lokali_id
    join public.profilet b on b.id = f.berberi_id
    join public.profilet k on k.id = f.klienti_id
    where f.statusi in ('konfirmuar', 'perfunduar')
      and f.fillon_me <= now() - interval '21 days' and f.fillon_me > now() - interval '22 days'
      and extract(hour from now() at time zone l.zona_kohore) between 9 and 19
      and exists (select 1 from public.tokenat_e_njoftimeve n where n.perdoruesi_id = f.klienti_id)
  loop
    insert into public.kujtesat_e_derguara (termini_id, lloji, fillon_me)
    values (v.id, 'rifreskimi', v.fillon_me)
    on conflict do nothing;
    continue when not found;

    -- "me Bujarin", "me Tarikun"; emrat me zanore mbeten si janë.
    v_berberi := case
      when v.berberi ~* '[kgh]$' then v.berberi || 'un'
      when v.berberi ~* '[^aeiouyë]$' then v.berberi || 'in'
      else v.berberi
    end;

    v_derguar := v_derguar + public.dergo_push(
      v.klienti_id,
      case when v.en then 'Time for a refresh?' else 'Koha për një rifreskim?' end,
      case
        when v.en then '3 weeks since your last ' || case when v.qethje then 'haircut' else 'visit' end || ' with ' || v.berberi || '.'
        else 'Kaluan 3 javë nga ' || case when v.qethje then 'qethja' else 'vizita' end || ' e fundit me ' || v_berberi || '.'
      end,
      case
        when v.punon then '/rezervo/berberi/' || v.berberi_id || '?sherbimet=' || coalesce(v.sherbimet, '')
        else '/rezervo/berberet'
      end,
      43200
    );
  end loop;
  return v_derguar;
end;
$$;

revoke all on function
  public.dergo_push(uuid, text, text, text, integer),
  public.dergo_kujtesat_e_rifreskimit()
  from public, anon, authenticated;
revoke all on function
  public.vendos_stilin(uuid, text, text),
  public.vendos_arsyen_e_anulimit(uuid, text),
  public.njofto_vonesen(uuid, integer)
  from public, anon;
grant execute on function
  public.vendos_stilin(uuid, text, text),
  public.vendos_arsyen_e_anulimit(uuid, text),
  public.njofto_vonesen(uuid, integer)
  to authenticated;

select cron.schedule('kujtesat-e-rifreskimit', '*/30 * * * *', 'select public.dergo_kujtesat_e_rifreskimit()');

commit;

-- Që API-ja t'i shohë menjëherë kolonat dhe funksionet e reja.
notify pgrst, 'reload schema';

-- Kontrolli: pritet "po" në të tre rreshtat.
select 'kolonat e terminit' as kontrolli,
  case when (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'terminet'
      and column_name in ('stili_emri', 'stili_kerkesa', 'arsyeja_e_anulimit', 'vonesa_min', 'vonesa_per')) = 5
  then 'po' else 'jo' end as gati
union all
select 'kujtesa aktive',
  case when exists (select 1 from cron.job where jobname = 'kujtesat-e-rifreskimit' and active) then 'po' else 'jo' end
union all
select 'funksionet e mbyllura',
  case when has_function_privilege('authenticated', 'public.dergo_push(uuid, text, text, text, integer)', 'EXECUTE')
    or has_function_privilege('anon', 'public.njofto_vonesen(uuid, integer)', 'EXECUTE')
  then 'jo' else 'po' end;
