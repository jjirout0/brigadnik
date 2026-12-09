import { useState } from 'react';
import { CalendarDays, Clock, Layers, ShieldCheck } from 'lucide-react';
import { signInWithGoogle } from '../firebase';

export function LoginView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setError('Přihlašovací okno bylo zavřeno před dokončením.');
      } else if (msg.includes('popup-blocked')) {
        setError('Prohlížeč zablokoval vyskakovací okno. Povol prosím vyskakovací okna pro tuto stránku.');
      } else if (msg.includes('unauthorized-domain')) {
        setError(
          'Tato publikovaná doména ještě není povolena ve Firebase Authentication (Authorized domains).'
        );
      } else {
        setError('Přihlášení se nezdařilo. Zkus to prosím znovu.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Brigádník
        </span>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'Přihlašuji…' : 'Přihlásit se'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight mb-4">
              Měj přesný přehled, kolik si vyděláš ze všech svých brigád
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-xl">
              Zapiš si více brigád s vlastní hodinovou sazbou, zadávej odpracované směny ke každému
              dni a hned uvidíš celkový výdělek za měsíc i za každou brigádu zvlášť.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-10">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.14 14.69 3.2 12.17 3.2 7.22 3.2 3.2 7.22 3.2 12.17s4.02 8.97 8.97 8.97c5.18 0 8.62-3.64 8.62-8.77 0-.59-.07-1.04-.14-1.27z"
                  />
                </svg>
                {loading ? 'Přihlašuji přes Google…' : 'Pokračovat přes Google účet'}
              </button>
              <span className="text-xs text-slate-500">
                Data se bezpečně ukládají do cloudu a synchronizují mezi zařízeními.
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
              <div>
                <Layers className="w-4 h-4 text-emerald-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Více brigád najednou</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Každá brigáda má svou výchozí sazbu a barevné rozlišení.
                </p>
              </div>
              <div>
                <Clock className="w-4 h-4 text-emerald-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Hodiny i od–do s pauzou</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Zadej přímo počet hodin nebo čas začátku a konce včetně pauzy.
                </p>
              </div>
              <div>
                <CalendarDays className="w-4 h-4 text-emerald-700 mb-2" />
                <h2 className="text-sm font-semibold text-slate-900 mb-1">Kalendář i tabulka</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Okamžitý výpočet hodin × sazby v měsíčním přehledu.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6">
            <div>
              <div className="flex items-baseline justify-between pb-4 border-b border-slate-100">
                <span className="text-sm font-medium text-slate-600">Ukázka měsíčního souhrnu</span>
                <span className="text-xs text-slate-500">Prosinec</span>
              </div>

              <div className="py-5 border-b border-slate-100">
                <div className="text-xs text-slate-500 mb-1">Celkový výdělek</div>
                <div className="font-mono tabular-nums text-3xl font-semibold text-emerald-700">
                  14 820 Kč
                </div>
                <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
                  78 h · 11 směn · průměr 190 Kč/h
                </div>
              </div>

              <div className="divide-y divide-slate-100 pt-2">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-900 truncate">Kavárna Mlýn</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 pl-4.5">
                      46 h · 180 Kč/h
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 whitespace-nowrap">
                    8 280 Kč
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-900 truncate">Sklad e-shopu</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 pl-4.5">
                      32 h · 204,38 Kč/h
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 whitespace-nowrap">
                    6 540 Kč
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Tvůj účet vidí pouze tvoje vlastní brigády a směny.</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
