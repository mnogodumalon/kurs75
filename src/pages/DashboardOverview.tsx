import { useEffect, useState } from 'react';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import type { Kurse, Anmeldungen, Dozenten, Teilnehmer, Raeume } from '@/types/app';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BookOpen, Users, GraduationCap, DoorOpen, ClipboardList, TrendingUp, CheckCircle, Clock, Euro } from 'lucide-react';
import { format, parseISO, isAfter, isToday } from 'date-fns';
import { de } from 'date-fns/locale';

interface Stats {
  kurse: Kurse[];
  anmeldungen: Anmeldungen[];
  dozenten: Dozenten[];
  teilnehmer: Teilnehmer[];
  raeume: Raeume[];
}

function KpiCard({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-card rounded-2xl p-5 flex flex-col gap-3 shadow-[var(--shadow-card)] border border-border">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-primary/10">
          <Icon size={15} className="text-primary" />
        </div>
      </div>
      <div>
        <span className="text-4xl font-bold tracking-tight text-foreground">{value}</span>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  );
}

const CHART_COLORS = ['oklch(0.48 0.19 264)', 'oklch(0.62 0.18 200)', 'oklch(0.72 0.16 155)', 'oklch(0.75 0.14 55)', 'oklch(0.65 0.20 30)'];

export default function DashboardOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const today = new Date();

  useEffect(() => {
    async function load() {
      try {
        const [kurse, anmeldungen, dozenten, teilnehmer, raeume] = await Promise.all([
          LivingAppsService.getKurse(),
          LivingAppsService.getAnmeldungen(),
          LivingAppsService.getDozenten(),
          LivingAppsService.getTeilnehmer(),
          LivingAppsService.getRaeume(),
        ]);
        setStats({ kurse, anmeldungen, dozenten, teilnehmer, raeume });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground">Lade Übersicht…</p>
        </div>
      </div>
    );
  }

  const k = stats?.kurse ?? [];
  const a = stats?.anmeldungen ?? [];
  const d = stats?.dozenten ?? [];
  const t = stats?.teilnehmer ?? [];
  const r = stats?.raeume ?? [];

  const activeKurse = k.filter(kurs => {
    const end = kurs.fields.enddatum ? parseISO(kurs.fields.enddatum) : null;
    return !end || isAfter(end, today) || isToday(end);
  });
  const upcomingKurse = k.filter(kurs => {
    const start = kurs.fields.startdatum ? parseISO(kurs.fields.startdatum) : null;
    return start && isAfter(start, today);
  });
  const bezahltCount = a.filter(an => an.fields.bezahlt).length;
  const unbezahltCount = a.length - bezahltCount;
  const gesamtUmsatz = a
    .filter(an => an.fields.bezahlt)
    .reduce((sum, an) => {
      const kursId = extractRecordId(an.fields.kurs);
      const kurs = k.find(ku => ku.record_id === kursId);
      return sum + (kurs?.fields.preis ?? 0);
    }, 0);

  const anmeldungenPerKurs = k.map(kurs => {
    const count = a.filter(an => extractRecordId(an.fields.kurs) === kurs.record_id).length;
    return { name: (kurs.fields.titel ?? '—').slice(0, 18), count };
  }).filter(x => x.count > 0).slice(0, 7);

  const pieData = [
    { name: 'Bezahlt', value: bezahltCount },
    { name: 'Ausstehend', value: unbezahltCount },
  ].filter(x => x.value > 0);

  const nextKurse = k
    .filter(kurs => kurs.fields.startdatum && isAfter(parseISO(kurs.fields.startdatum), today))
    .sort((x, y) => (x.fields.startdatum ?? '').localeCompare(y.fields.startdatum ?? ''))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div
        className="rounded-3xl p-8 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, oklch(0.48 0.19 264), oklch(0.38 0.16 280))', boxShadow: '0 8px 32px oklch(0.48 0.19 264 / 0.25)' }}
      >
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 50%, white 0%, transparent 60%)' }} />
        <div className="relative z-10">
          <p className="text-white/70 text-sm font-medium uppercase tracking-widest mb-2">Willkommen im</p>
          <h1 className="text-4xl font-bold tracking-tight">KursManager</h1>
          <p className="mt-2 text-white/75 text-lg font-light">
            {k.length} Kurs{k.length !== 1 ? 'e' : ''} · {t.length} Teilnehmer · {a.length} Anmeldungen
          </p>
        </div>
        <div className="relative z-10 mt-6 flex flex-wrap gap-3">
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
            <CheckCircle size={14} className="text-white/80" />
            <span className="text-sm font-medium">{activeKurse.length} aktive Kurse</span>
          </div>
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
            <Clock size={14} className="text-white/80" />
            <span className="text-sm font-medium">{upcomingKurse.length} bevorstehende Kurse</span>
          </div>
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
            <Euro size={14} className="text-white/80" />
            <span className="text-sm font-medium">{gesamtUmsatz.toLocaleString('de-DE')} € Umsatz</span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard icon={BookOpen} label="Kurse" value={k.length} sub={`${activeKurse.length} aktiv`} />
        <KpiCard icon={GraduationCap} label="Dozenten" value={d.length} sub="im System" />
        <KpiCard icon={Users} label="Teilnehmer" value={t.length} sub="registriert" />
        <KpiCard icon={DoorOpen} label="Räume" value={r.length} sub="verfügbar" />
        <KpiCard icon={ClipboardList} label="Anmeldungen" value={a.length} sub={`${bezahltCount} bezahlt`} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-2xl p-6 border border-border" style={{ boxShadow: '0 1px 3px oklch(0.18 0.018 250 / 0.08), 0 4px 16px oklch(0.18 0.018 250 / 0.06)' }}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold">Anmeldungen pro Kurs</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Anzahl der Anmeldungen je Kurs</p>
            </div>
            <TrendingUp size={16} className="text-muted-foreground" />
          </div>
          {anmeldungenPerKurs.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={anmeldungenPerKurs} barSize={28} margin={{ left: -20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'oklch(0.52 0.015 250)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'oklch(0.52 0.015 250)' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'oklch(0.93 0.025 264)', radius: 8 } as React.SVGProps<SVGRectElement>}
                  contentStyle={{ background: 'white', border: '1px solid oklch(0.90 0.008 264)', borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ fontWeight: 600 }}
                />
                <Bar dataKey="count" name="Anmeldungen" fill="oklch(0.48 0.19 264)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Noch keine Anmeldungen vorhanden
            </div>
          )}
        </div>

        <div className="bg-card rounded-2xl p-6 border border-border" style={{ boxShadow: '0 1px 3px oklch(0.18 0.018 250 / 0.08), 0 4px 16px oklch(0.18 0.018 250 / 0.06)' }}>
          <div className="mb-6">
            <h2 className="text-base font-semibold">Zahlungsstatus</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Bezahlte vs. ausstehende Anmeldungen</p>
          </div>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'white', border: '1px solid oklch(0.90 0.008 264)', borderRadius: 12, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 mt-3">
                {pieData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                      <span className="text-muted-foreground">{item.name}</span>
                    </div>
                    <span className="font-semibold">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Noch keine Anmeldungen
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Courses */}
      <div className="bg-card rounded-2xl p-6 border border-border" style={{ boxShadow: '0 1px 3px oklch(0.18 0.018 250 / 0.08), 0 4px 16px oklch(0.18 0.018 250 / 0.06)' }}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold">Bevorstehende Kurse</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Nächste geplante Veranstaltungen</p>
          </div>
          <Clock size={16} className="text-muted-foreground" />
        </div>
        {nextKurse.length > 0 ? (
          <div className="space-y-3">
            {nextKurse.map(kurs => {
              const dozentId = extractRecordId(kurs.fields.dozent);
              const dozentObj = d.find(doz => doz.record_id === dozentId);
              const raumId = extractRecordId(kurs.fields.raum);
              const raumObj = r.find(ra => ra.record_id === raumId);
              const anmeldungenFuerKurs = a.filter(an => extractRecordId(an.fields.kurs) === kurs.record_id).length;
              const max = kurs.fields.max_teilnehmer ?? 0;
              const auslastung = max > 0 ? Math.round((anmeldungenFuerKurs / max) * 100) : null;

              return (
                <div key={kurs.record_id} className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex flex-col items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-primary leading-none">
                      {kurs.fields.startdatum ? format(parseISO(kurs.fields.startdatum), 'dd', { locale: de }) : '—'}
                    </span>
                    <span className="text-[10px] text-primary/70 uppercase tracking-wide">
                      {kurs.fields.startdatum ? format(parseISO(kurs.fields.startdatum), 'MMM', { locale: de }) : ''}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{kurs.fields.titel}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      {dozentObj && <span className="text-xs text-muted-foreground">{dozentObj.fields.name}</span>}
                      {raumObj && <span className="text-xs text-muted-foreground">· {raumObj.fields.raumname}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-xs font-medium text-foreground">
                      {anmeldungenFuerKurs}{max > 0 ? `/${max}` : ''} TN
                    </span>
                    {auslastung !== null && (
                      <div className="w-16 h-1.5 rounded-full bg-border overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(auslastung, 100)}%`,
                            background: auslastung >= 80 ? 'oklch(0.65 0.20 30)' : 'oklch(0.48 0.19 264)',
                          }}
                        />
                      </div>
                    )}
                    {kurs.fields.preis != null && (
                      <span className="text-xs text-muted-foreground">{kurs.fields.preis} €</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
            Keine bevorstehenden Kurse
          </div>
        )}
      </div>
    </div>
  );
}
