import { useState } from 'react';
import { Home, Languages, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { translations } from '../i18n/translations';
import { Links } from './Links';
import { useLanguage } from '../context/LanguageContext';
import { DeveloperNote } from './DeveloperNote';
import { ValidationMessage } from './common/ValidationMessage';
import { ResponsiveVisualFrame } from './common/ResponsiveVisualFrame';
import { extendedGcdGenerator, binaryExtendedGcdGenerator, ExtendedGcdStep, BinaryExtendedGcdStep } from '../lib/algorithms/extended_gcd';

import { motion, AnimatePresence } from 'framer-motion';

type AlgorithmMode = 'traditional' | 'binary';
type Inputs = { a: string; b: string; mode: AlgorithmMode };
type GcdResult = { gcd: bigint; x: bigint; y: bigint };

type AlgorithmRun<Mode extends AlgorithmMode, Step> = {
  a: string;
  b: string;
  mode: Mode;
  generator: Generator<Step, GcdResult, void> | null;
  steps: Step[];
  result: GcdResult | null;
};

type Run = AlgorithmRun<'traditional', ExtendedGcdStep> | AlgorithmRun<'binary', BinaryExtendedGcdStep>;

function advanceRun<Mode extends AlgorithmMode, Step>(run: AlgorithmRun<Mode, Step>): AlgorithmRun<Mode, Step> {
  if (!run.generator) return run;

  const next = run.generator.next();
  if (next.done) return { ...run, generator: null, result: next.value };
  return { ...run, steps: [...run.steps, next.value] };
}

export function ExtendedGcd() {
  const [inputs, setInputs] = useState<Inputs>({ a: '240', b: '46', mode: 'traditional' });
  const [run, setRun] = useState<Run | null>(null);
  const [validationErrorKey, setValidationErrorKey] = useState<string | null>(null);

  const { lang, setLang } = useLanguage();
  const t = translations[lang];

  const updateInput = <Key extends keyof Inputs>(key: Key, value: Inputs[Key]) => {
    if (inputs[key] === value) return;

    setInputs({ ...inputs, [key]: value });
    setRun(null);
    setValidationErrorKey(null);
  };

  const initAlgorithm = () => {
    const { a, b, mode } = inputs;
    if (!a || !b) {
      setRun(null);
      setValidationErrorKey('inputRequired');
      return;
    }

    try {
      const aValue = BigInt(a);
      const bValue = BigInt(b);
      const initialRun = { a, b, steps: [], result: null };
      setRun(mode === 'traditional'
        ? { ...initialRun, mode, generator: extendedGcdGenerator(aValue, bValue) }
        : { ...initialRun, mode, generator: binaryExtendedGcdGenerator(aValue, bValue) });
      setValidationErrorKey(null);
    } catch {
      setRun(null);
      setValidationErrorKey('invalidInput');
    }
  };

  const handleNextStep = () => {
    if (!run) return;
    // Narrow the mode to keep the generator and its step history typed together.
    setRun(run.mode === 'traditional' ? advanceRun(run) : advanceRun(run));
  };

  return (
    <div className="safe-app-x safe-app-bottom max-w-5xl mx-auto py-4 sm:py-6 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            to="/"
            className="learning-secondary flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            {t.backToHome}
          </Link>
          <h1 className="learning-title min-w-0">
            {t.extendedGcdTitle}
          </h1>
        </div>
        <button
          onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
          className="learning-primary flex items-center justify-center gap-2"
        >
          <Languages className="w-4 h-4" />
          {t.language}
        </button>
      </div>

      <p className="text-gray-600 text-lg">{t.extendedGcdDescription}</p>

      {/* Inputs */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-2">
          <label className="block text-sm font-medium text-gray-700">a</label>
          <input 
            type="text" 
            aria-label="a"
            value={inputs.a}
            onChange={(e) => updateInput('a', e.target.value.replace(/\D/g, ''))}
            className="touch-target w-full rounded-lg border px-4 py-2 font-mono focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex-1 space-y-2">
          <label className="block text-sm font-medium text-gray-700">b</label>
          <input 
            type="text" 
            aria-label="b"
            value={inputs.b}
            onChange={(e) => updateInput('b', e.target.value.replace(/\D/g, ''))}
            className="touch-target w-full rounded-lg border px-4 py-2 font-mono focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex-1 space-y-2">
          <label className="block text-sm font-medium text-gray-700">{t.algorithmLabel}</label>
          <select 
            aria-label={t.algorithmLabel}
            value={inputs.mode}
            onChange={(e) => updateInput('mode', e.target.value as AlgorithmMode)}
            className="touch-target w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-500"
          >
            <option value="traditional">{t.traditionalExtendedGcd}</option>
            <option value="binary">{t.binaryExtendedGcd}</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
           <button 
             onClick={initAlgorithm}
             className="touch-target px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
           >
             {t.initialize}
           </button>
        </div>
      </div>

      <ValidationMessage errorKey={validationErrorKey} messages={t} />

      <div className="flex flex-wrap gap-3 sm:gap-4">
        <button 
          onClick={handleNextStep}
          disabled={!run?.generator}
          className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-500 px-6 py-3 font-bold text-white shadow-md transition-colors hover:bg-blue-600 disabled:opacity-50 sm:flex-none"
        >
          <Play className="w-5 h-5 fill-current" />
          {t.nextStep}
        </button>
      </div>

      {run?.result && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-6 rounded-xl border-2 text-center text-xl font-black shadow-inner bg-green-100 text-green-800 border-green-300"
        >
          GCD = {run.result.gcd.toString()}<br/>
          {t.bezoutIdentity}: ({run.a})×({run.result.x.toString()}) + ({run.b})×({run.result.y.toString()}) = {run.result.gcd.toString()}
        </motion.div>
      )}

      {/* Traditional Steps */}
      {run?.mode === 'traditional' && run.steps.length > 0 && (
        <ResponsiveVisualFrame
          label={lang === 'zh' ? '扩展 GCD 步骤' : 'Extended GCD steps'}
          minWidth={720}
          className="rounded-xl border"
        >
          <table className="w-full text-left font-mono">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3">a</th><th className="p-3">b</th><th className="p-3">q</th><th className="p-3">r</th>
                <th className="p-3">s (x)</th><th className="p-3">t (y)</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {run.steps.map((s, i) => (
                  <motion.tr key={i} initial={{opacity: 0}} animate={{opacity: 1}} className="border-t">
                    <td className="p-3">{s.a.toString()}</td>
                    <td className="p-3">{s.b.toString()}</td>
                    <td className="p-3">{s.quotient.toString()}</td>
                    <td className="p-3">{s.remainder.toString()}</td>
                    <td className="p-3">{s.x.toString()}</td>
                    <td className="p-3">{s.y.toString()}</td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </ResponsiveVisualFrame>
      )}

      {/* Binary Steps */}
      {run?.mode === 'binary' && run.steps.length > 0 && (
        <ResponsiveVisualFrame
          label={lang === 'zh' ? '二进制扩展 GCD 步骤' : 'Binary extended GCD steps'}
          minWidth={840}
          className="rounded-xl border"
        >
          <table className="w-full text-left font-mono text-sm leading-relaxed">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2">{t.actionLabel}</th>
                <th className="p-2">u</th><th className="p-2">v</th>
                <th className="p-2">A (x1)</th><th className="p-2">B (x2)</th>
                <th className="p-2">C (y1)</th><th className="p-2">D (y2)</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {run.steps.map((s, i) => (
                  <motion.tr key={i} initial={{opacity: 0}} animate={{opacity: 1}} className="border-t">
                    <td className="p-2 text-indigo-600 font-bold">{lang === 'zh' ? ({'Shift by 1 (both even)': '两数均为偶数，同时折半', 'Halve u (u is even)': 'u 为偶数，将 u 折半', 'Halve v (v is even)': 'v 为偶数，将 v 折半', 'Subtract (u = u - v)': '相减：u = u − v', 'Subtract (v = v - u)': '相减：v = v − u'}[s.action] ?? s.action) : s.action}</td>
                    <td className="p-2">{s.u.toString()}</td>
                    <td className="p-2">{s.v.toString()}</td>
                    <td className="p-2">{s.x1.toString()}</td>
                    <td className="p-2">{s.x2.toString()}</td>
                    <td className="p-2">{s.y1.toString()}</td>
                    <td className="p-2">{s.y2.toString()}</td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </ResponsiveVisualFrame>
      )}

      <DeveloperNote noteKey="devNoteExtendedGcd" />
      <Links lang={lang} />
    </div>
  );
}
