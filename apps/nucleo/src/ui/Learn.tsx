import type { Lang } from '../i18n';

type Block = { h: string; p?: string; list?: string[] };

const CONTENT: Record<Lang, { title: string; lede: string; blocks: Block[]; doctor: Block; note: string }> = {
  es: {
    title: 'Aprender',
    lede: 'Lo básico para practicar con calma. Es información general y no reemplaza una evaluación profesional.',
    blocks: [
      { h: 'Qué es el suelo pélvico', p: 'Es un grupo de músculos en la base de la pelvis que sostiene la vejiga y el intestino, y en las mujeres también el útero. Ayuda a controlar la orina y los gases. Lo tienen todas las personas.' },
      { h: 'Cómo encontrar los músculos', list: [
        'Imagina que aguantas las ganas de soltar un gas: el músculo que aprietas es parte del suelo pélvico.',
        'Imagina que aguantas las ganas de orinar. Sentirás que algo se eleva hacia adentro.',
        'Los glúteos, el abdomen y los muslos deberían quedarse quietos y relajados.'
      ] },
      { h: 'Cómo hacerlo bien', list: [
        'Siéntate o recuéstate cómodo, con las piernas un poco separadas.',
        'Aprieta y eleva hacia adentro, sostén lo que indique la sesión y después suelta por completo.',
        'Respira normal todo el tiempo. Contener el aire es la señal de que estás empujando con el abdomen.',
        'Soltar del todo importa tanto como apretar. Si no puedes relajarte, para y descansa.',
        'Empieza con pocas repeticiones. Sube de nivel solo cuando te salga cómodo.'
      ] },
      { h: 'Qué evitar', list: [
        'No lo practiques mientras orinas. Detener el chorro como ejercicio puede impedir que la vejiga se vacíe bien.',
        'No aprietes con fuerza máxima ni por más tiempo del que puedes sostener bien.',
        'No sigas si te duele.'
      ] }
    ],
    doctor: { h: 'Cuándo hablar con un profesional', list: [
      'Si sientes dolor durante el ejercicio o después.',
      'Si tienes pérdidas de orina, peso o presión en la zona, o los síntomas empeoran.',
      'Durante el embarazo, después del parto o después de una cirugía de la zona.',
      'Si no estás seguro de estar usando los músculos correctos. Un fisioterapeuta de suelo pélvico lo puede revisar contigo.'
    ] },
    note: 'Núcleo no diagnostica ni trata ninguna condición. Las rutinas son ejemplos generales para practicar, no una indicación médica.'
  },
  en: {
    title: 'Learn',
    lede: 'The basics to practise calmly. This is general information and doesn’t replace a professional assessment.',
    blocks: [
      { h: 'What the pelvic floor is', p: 'A group of muscles at the base of the pelvis that supports the bladder and bowel, and the uterus in women. It helps you control urine and wind. Everyone has one.' },
      { h: 'How to find the muscles', list: [
        'Imagine stopping yourself from passing wind: the muscle you squeeze is part of the pelvic floor.',
        'Imagine holding in urine. You should feel a lift inward.',
        'Your buttocks, belly and thighs should stay still and relaxed.'
      ] },
      { h: 'How to do it well', list: [
        'Sit or lie down comfortably with your legs slightly apart.',
        'Squeeze and lift inward, hold for as long as the session says, then let go completely.',
        'Breathe normally the whole time. Holding your breath is a sign you’re pushing with your belly.',
        'Letting go fully matters as much as squeezing. If you can’t relax, stop and rest.',
        'Start with a few reps. Move up a level only when it feels easy.'
      ] },
      { h: 'What to avoid', list: [
        'Don’t practise while you urinate. Stopping the flow as an exercise can keep the bladder from emptying properly.',
        'Don’t squeeze at full force or for longer than you can hold well.',
        'Don’t carry on if it hurts.'
      ] }
    ],
    doctor: { h: 'When to talk to a professional', list: [
      'If you feel pain during or after the exercise.',
      'If you leak urine, feel heaviness or pressure in the area, or your symptoms get worse.',
      'During pregnancy, after giving birth or after surgery in the area.',
      'If you’re not sure you’re using the right muscles. A pelvic floor physiotherapist can check with you.'
    ] },
    note: 'Núcleo doesn’t diagnose or treat any condition. The routines are general examples to practise, not medical advice.'
  }
};

export function Learn({ lang }: { lang: Lang }) {
  const c = CONTENT[lang];
  return (
    <section className="screen learn" aria-labelledby="learn-h">
      <h1 id="learn-h">{c.title}</h1>
      <p className="lede">{c.lede}</p>
      {c.blocks.map(b => (
        <article key={b.h}>
          <h2>{b.h}</h2>
          {b.p && <p>{b.p}</p>}
          {b.list && <ul>{b.list.map(li => <li key={li}>{li}</li>)}</ul>}
        </article>
      ))}
      <article className="doctor">
        <h2>{c.doctor.h}</h2>
        <ul>{c.doctor.list!.map(li => <li key={li}>{li}</li>)}</ul>
      </article>
      <p className="fine">{c.note}</p>
    </section>
  );
}
