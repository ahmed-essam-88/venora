import { ctx } from '@/lib/page';
import { aiStatus } from '@/lib/assist';
import { Assistant } from '@/components/Assistant';
export default async function Page() {
  const { d } = await ctx(); const st = await aiStatus();
  return (<div className="max-w-3xl mx-auto space-y-6"><h1 className="h-serif text-4xl">{d.assistant}</h1>
    <p className="text-sm text-ink/70">Describe what you want in English or Arabic, for example: &quot;black sneakers for men under 2000&quot; or &quot;فستان نسائي لفرح&quot;. Product discovery below is rule-based keyword matching and always works. The chat reply uses a local AI model (Ollama) only when one is running.</p>
    <p className={`text-xs p-2 ${st.available ? 'bg-moss/10' : 'bg-sand'}`}>AI model status: {st.available ? `ready (${st.model})` : `unavailable. ${st.message}`}</p><Assistant aiReady={st.available} /></div>);
}
