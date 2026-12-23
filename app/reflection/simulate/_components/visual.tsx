import { useEffect, useRef } from 'react'
import type { sorting } from '../../../_lib/store'
import { Preview } from '../../../_components/preview'

type Pins = ReturnType<typeof sorting>['pins']
export type Group = {uid:string, icon:number, name:string, ids:number[], picks:number[], rank:number|null}

export function Studio({pins,groups,commit,hidden}:{pins:Pins,groups:Group[],commit:(groups:Group[])=>void,hidden:boolean}) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(()=>{
    function receive(event:MessageEvent){
      if(hidden || event.source!==frame.current?.contentWindow || event.data?.type!=='sorted') return
      const incoming:Group[] = event.data.groups
      const order = groups.filter(g=>g.rank && incoming.some(item=>item.uid===g.uid))
        .sort((a,b)=>a.rank!-b.rank!).map(g=>g.uid)
      commit(incoming.map(g=>({
        ...g, rank:order.indexOf(g.uid)+1 || null,
        picks:groups.find(item=>item.uid===g.uid)?.picks.filter(id=>g.ids.includes(id)) ?? []
      })))
    }
    window.addEventListener('message',receive)
    return ()=>window.removeEventListener('message',receive)
  },[hidden,groups,commit])
  useEffect(()=>{
    if(!hidden && groups.length) frame.current?.contentWindow?.postMessage({
      type:'names',names:Object.fromEntries(groups.map(g=>[g.uid,g.name]))
    },'*')
  },[hidden,groups])
  return <iframe hidden={hidden} ref={frame} title="Visual sorting" sandbox="allow-scripts"
    className="w-full flex-1 border-0" src="/reflection/simulate/studio"
    onLoad={()=>frame.current?.contentWindow?.postMessage({
      type:'pins',pins:pins.map(p=>({id:p.id,image:p.image_url,
        title:p.title || (p.source_url && new URL(p.source_url).hostname) || p.type}))
    },'*')}/>
}

export function GroupChoices({groups,pins,select,rename}:{groups:Group[],pins:Pins,
  select?:(id:number)=>void,rename:(uid:string,name:string)=>void}) {
  const colors=['#2464cf','#8645c4','#d45517','#398142','#c9336b','#00837c','#ab7507','#494ba6']
  const full=groups.filter(g=>g.rank).length>=3
  return <section className="my-auto py-10">
    <p>Step 2 of 5</p>
    <h1 className="my-3">Choose {['','one group','one or two groups','three groups'][Math.min(groups.length,3)]}</h1>
    {select && <p>Name each selected group before continuing. Select again to undo.</p>}
    <div className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {groups.map((g,i)=><div key={g.uid}>
        <button className="secondary w-full" aria-pressed={!!g.rank} disabled={!select||full&&!g.rank}
          onClick={()=>select?.(i+1)}>
          <span style={{color:colors[g.icon>>3],fontSize:20}}>{'■▲◆●✚⬢★◐'[g.icon%8]}</span>
          {g.rank && ' ✓ '+g.rank} {g.name} · {g.ids.length} {g.ids.length===1?'pin':'pins'}
          <span className="mt-2 grid grid-cols-3 gap-1">
            {g.ids.slice(0,3).map(id=>{
              const pin=pins.find(p=>p.id===id)!
              return <span className="truncate" key={id}><Preview src={pin.image_url} title={pin.title||pin.type}/></span>
            })}
          </span>
        </button>
        {select && g.rank && <label className="mt-2 block">Group name
          <input className="block w-full rounded border p-2" required value={g.name}
            onChange={e=>rename(g.uid,e.target.value)} placeholder="What connects these pins?"/>
        </label>}
      </div>)}
    </div>
  </section>
}
