import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Clock3,ArrowRight,ArrowLeft,RotateCcw,MessagesSquare,Flag,Timer,Check,ChevronRight,LayoutGrid,Bot} from 'lucide-react'
import {scenario as s,type Chat} from './scenario'
import '@fontsource-variable/manrope'
import './style.css'
import {Volume2,VolumeX} from 'lucide-react'

type Media = typeof import('./public/media/manifest.json')
const missionImages = ['mission-01','mission-02','mission-03','mission-04','mission-05'] as const
let media:Media | undefined

const key='pixel-fest-v1'
type State={step:number; survey:number[][]; choices:number[]; attempts:number[]; role:number; catalog:boolean}
const initial:State={step:0,survey:[[],[],[]],choices:[],attempts:[],role:-1,catalog:false}
const steps=[-1,-1,0,1,2,2,3,3,4]
function read():State{
 try{return JSON.parse(localStorage.getItem(key)||'null')??initial}catch{return initial}
}
function Messages({lines}:{lines:Chat}){
 return <div className="messages">{lines.map(([who,msg],i)=><div className={'row '+(who==='Соня'?'sonya':'')} key={i}>
 <span className="avatar" aria-hidden><img {...media?.images[who==='Соня'?'sonya':'pixel']}/></span>
 <div className="bubble"><strong>{who}</strong>{msg}</div></div>)}</div>
}
function App(){
 const [sound,setSound]=useState(false)
 const audio=useRef<HTMLAudioElement|null>(null)
 const play=(name:keyof Media['sounds'])=>{
 if(!sound||!media)return
 audio.current?.pause()
 const clip=new Audio(media.sounds[name].src)
 audio.current=clip
 void clip.play().catch(()=>{})
 }
 const [g,set]=useState(read)
 const [failed,warn]=useState(false)
 const main=useRef<HTMLElement>(null)
 const {step,survey,choices,attempts,catalog}=g
 const i=steps[step], m=s.missions[i], puzzle=step===4||step===6
 const picked=(puzzle?attempts:choices)[i]??-1
 const ranked=s.roles.map((r,id)=>{
 const matches=s.missions.flatMap((mission,j)=>{
 const a=mission.actions[choices[j]]
 return a?.role===id?['Миссия '+(j+1)+' · '+a.label]:[]
 })
 const interest=survey[0].includes(id)
 return {...r,id,points:matches.length*2+Number(interest),reasons:interest?[...matches,'Интерес из анкеты · '+r.interest]:matches}
 }).sort((a,b)=>b.points-a.points||a.id-b.id)
 const leaders=ranked.filter(r=>r.points===ranked[0].points)
 const role=ranked.find(r=>r.id===g.role)??(leaders.length===1?leaders[0]:undefined)
 useEffect(()=>{
 try{if(g===initial)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(g))}catch{warn(true)}
 },[g])
 useEffect(()=>{
 const card=main.current?.querySelector('article')
 if(card && g.role>=0){
 card.focus()
 card.scrollIntoView({block:'start'})
 }else{
 main.current?.focus()
 window.scrollTo(0,0)
 }
 },[step,picked,catalog,g.role])
 const update=(patch:Partial<State>)=>{
 if(patch.step===9)play(leaders.length===1?'game-completed':'bot-message')
 else if(patch.step!==undefined && steps[patch.step]>=0 && steps[patch.step]!==i)play('bot-message')
 else if(!role && !catalog && patch.role!==undefined && patch.role>=0)play('game-completed')
 set({...g,...patch})
 }
 const go=(step:number)=>update({step,role:-1,catalog:false})
 const next=(label:string)=><button className="primary" onClick={()=>go(step+1)}>{label}<ArrowRight/></button>
 const toggle=(j:number,k:number)=>{
 const old=survey[j]
 const a=old.includes(k)?old.filter(x=>x!==k):j===2||j===1&&k===0?[k]:[...old.filter(x=>j!==1||x!==0),k]
 update({survey:survey.map((v,n)=>n===j?a:v)})
 }
 const choose=(k:number)=>{
 if(k>=0){
 if(puzzle)play(k===m.puzzle!.correct?'puzzle-correct':'puzzle-retry')
 else if(k%2)play('bot-message')
 }
 const arr=[...(puzzle?attempts:choices)]
 arr[i]=k
 update(puzzle?{attempts:arr}:{choices:arr})
 }
 const list=(items:typeof ranked,task=false)=><div className="grid">{items.map(r=><button key={r.id} onClick={()=>update({role:r.id,catalog:false})}><span>{task?r.interest:r.name}<small>{task?r.name+' · ':''}Баллы — {r.points}</small></span><ChevronRight/></button>)}</div>
 const back=()=>catalog?update({catalog:false}):step===9&&g.role>=0?update({role:-1}):go(step-1)
 return <>
 <header><div className="bar"><span className="logo"><Bot/></span>Школьный фестиваль
 <span className="time" title="Время по сюжету"><Clock3 size={18}/>{m?.time??(step===9?'09:00':'08:42')}</span>
 {media&&<button className="sound" aria-label="Звук" aria-pressed={sound} title={sound?'Выключить звук':'Включить звук'} onClick={()=>{
 audio.current?.pause()
 setSound(!sound)
 }}>{sound?<Volume2 size={20}/>:<VolumeX size={20}/>}</button>}
 {step>0&&<button className="reset" onClick={()=>{if(confirm('Удалить ответы и начать сначала?'))set(initial)}} title="Пройти заново" aria-label="Пройти заново"><RotateCcw size={18}/><span>Пройти заново</span></button>}</div></header>
 <main ref={main} tabIndex={-1}>
 {failed&&<p role="alert">Браузер запретил сохранение. Прогресс может потеряться при перезагрузке.</p>}
 {step>0&&<nav><button onClick={back}><ArrowLeft size={18}/>Назад</button>{m&&<>Миссия {i+1} из 5<div className="track">{s.missions.map((_,n)=><i key={n} className={n<=i?'lit':''}/>)}</div></>}</nav>}
 {step===0&&<>
 <section className="hero"><div className="meta"><Flag size={17}/>5 миссий <Timer size={18}/>12–15 минут</div>
 <h1>Кто ты в<br/>команде <em>ИИ?</em></h1>
 {next('Вступить в команду')}<img {...media?.images.intro}/></section>
 <h2><MessagesSquare/>Чат команды <b>3 участника</b></h2>
 <p className="intro">{s.intro}</p><Messages lines={s.opening}/>
 </>}
 {step===1&&<>
 <h1>Анкета стажёра</h1>
 <p>Любой вопрос можно пропустить. Интересы влияют на рекомендации, остальные ответы помогут подобрать подсказки.</p>
 <button className="link" onClick={()=>update({step:2,survey:[[],[],[]]})}>Пропустить анкету <ArrowRight/></button>
 {s.survey.map(({q,a},j)=><section key={q}><h2>{q}</h2><p>{['До двух вариантов','Можно выбрать несколько','Один вариант'][j]}</p><div className="grid">{a.map((v,k)=>{
 const on=survey[j].includes(k)
 return <button key={v} aria-pressed={on} disabled={!j&&!on&&survey[0].length===2} onClick={()=>toggle(j,k)}><span className="box">{on&&<Check size={16}/>}</span>{v}</button>
 })}</div></section>)}
 {next('К первой миссии')}</>}
 {m&&<>
 <img className="scene" {...media?.images[missionImages[i]]}/>
 <h1>{m.title}</h1><p>{m.intro}</p><Messages lines={m.chat}/>
 <section>{puzzle&&<strong>Мини-головоломка · без баллов</strong>}
 <h2>{puzzle?m.puzzle!.q:'Какую задачу возьмёшь на себя?'}</h2>
 {picked<0?<div className="grid">{(puzzle?m.puzzle!.options:m.actions.map(a=>a.label)).map((v,k)=><button key={v} onClick={()=>choose(k)}><span className="num">{'АБВГ'[k]}</span>{v}</button>)}</div>:<>
 <div className="row player"><p className="mine">{puzzle?m.puzzle!.options[picked]:m.actions[picked].label}</p><span className="avatar"><img {...media?.images.player}/></span></div>
 <div role="status">{puzzle?<p><strong>{picked===m.puzzle!.correct?'Верно!':'Не совсем.'}</strong> Лучший вариант — {m.puzzle!.why}</p>:<Messages lines={[[picked%2?'Пиксель':'Соня',m.actions[picked].reply]]}/>}</div>
 <footer><button onClick={()=>choose(-1)}><RotateCcw size={18}/>{puzzle?'Попробовать ещё раз':'Изменить выбор'}</button>{next(puzzle?'Продолжить':i===4?'Узнать результат':'Следующая миссия')}</footer></>}</section></>}
 {step===9&&(catalog?<><h1>Все профессии</h1>{list([...ranked].sort((a,b)=>a.id-b.id))}</>:<>
 <div className="row"><img className="ending" {...media?.images.ending}/><Messages lines={s.ending}/></div>
 {leaders.length>1&&<section><h2>Какую из этих задач тебе хочется попробовать завтра?</h2><p>У этих ролей поровну баллов. Можно открыть любую.</p>{list(leaders,true)}
 {!role&&<button className="link" onClick={()=>update({role:leaders[0].id})}>Пропустить вопрос</button>}</section>}
 {role&&<>
 <article tabIndex={-1}><strong>{leaders.includes(role)?'Тебе стоит попробовать':'Из каталога'} · Баллы — {role.points}</strong>
 <h1>{role.name}</h1><p>{role.job}</p></article>
 <h2>Твои решения</h2>{role.reasons.length?role.reasons.map(x=><p className="reason" key={x}>{x}</p>):<p>Пока нет выборов в пользу этой роли.</p>}
 <small>За каждую задачу — 2 балла, за интерес — 1.</small>
 <section className="trial"><h2>Первая мини-проба</h2>
 <p>{['Сначала разбери пример на школьном фестивале.','Попробуй самостоятельно, затем проверь результат.','Обсуди задание с другом и сравни ваши решения.'][survey[2][0]]}</p>{role.trial}
 <p>{['Начни с одного простого случая на бумаге.','Запиши свои наблюдения в таблицу.','Подумай, какую проверку можно автоматизировать кодом.','Покажи результат на макете экрана.','Придумай неожиданный запрос для проверки результата.'][survey[1][0]]}</p></section>
 <h2>Ещё можно попробовать</h2>{list(ranked.filter(r=>r.points&&r!==role).slice(0,2))}
 </>}
 <p>Это рекомендация по твоим игровым выборам. Можно попробовать несколько ролей.</p>
 <button className="primary" onClick={()=>update({catalog:true})}><LayoutGrid/>Все 10 профессий</button></>)}
 </main></>
}
fetch('/media/manifest.json')
 .then(response=>response.json())
 .then(data=>{media=data})
 .catch(()=>{})
 .finally(()=>createRoot(document.getElementById('root')!).render(<App/>))

