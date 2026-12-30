import {icon,icons} from './icons.js';
import {cues,amplitudes} from './assets/walk.js';
import {waves} from './assets/waves.js';

const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width: 767px)');
const firstLesson='assets/lesson-first.m4a';

const endStart=.734;
const video=$('#guide');

const press=(btn,v)=>btn.setAttribute('aria-pressed',String(v));
function change(button,key,label){
  const img=$('i',button);
  if(img && img.dataset.icon!==key) icon(img,key);
  const span=$('span',button);
  if(span && span.textContent!==label) span.textContent=label;
  button.setAttribute('aria-label',label);
}
function fade(el,dy=5){
  if(!reduced.matches) el.animate([{opacity:.22,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
}
let messageTimer;
function notify(msg){
  const node=$('#toast');
  node.textContent=msg;node.classList.add('show');
  clearTimeout(messageTimer);messageTimer=setTimeout(()=>node.classList.remove('show'),3000);
}
icons();
$('#year').textContent=new Date().getFullYear();
if(/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
  $$('[data-device]').forEach(n=>n.textContent=n.textContent.replaceAll('iPhone','iPad'));
  $('#install').dataset.title='在 iPad 上试试随声听';
}
function draw(node,id,source=waves){
  const levels=source[id];
  const bars=levels.map((v,i)=>'<rect x="'+(i*7+1.35)+'" y="'+(50-v*.5)+'" width="4.3" height="'+v+'" rx="2.15" />').join('');
  const layer='<svg viewBox="0 0 588 100" preserveAspectRatio="none" aria-hidden="true" fill="currentColor">'+bars+'</svg>';
  node.innerHTML=layer+layer;
  progress(node,0);
}
function progress(node,value){
  node.style.setProperty('--progress',Math.max(0,Math.min(value,1))*100+'%');
  node.classList.toggle('active',value>0 && value<.999);
}
// Only one audio clip or film can be playing at a time.
let current=null,frame=0;
function stopSound(){
  video.pause();
  if(!current) return;
  const item=current;current=null;
  cancelAnimationFrame(frame);
  item.audio.pause();
  clearTimeout(item.wait);clearTimeout(item.stall);
  item.end?.('stop');
  item.audio.removeAttribute('src');item.audio.load();
}
function pauseSound(){
  video.pause();
  if(current?.pending||current?.id==='example') stopSound();
  else current?.audio.pause();
}
function play(track){
  if(track.id!=="walk"&&!dock.hidden&&current?.id!=="walk")clearDemo();
  if(current && current.id===track.id){
    if(current.pending){stopSound();return}
    if(!current.audio.paused){current.audio.pause();return}
    current.resume();return;
  }
  stopSound();
  const audio=track.audio||(track.id==="walk"?voiceTour:new Audio());
  const item=current={...track,audio,pending:true};
  function cleanup(){
    clearTimeout(item.wait);clearTimeout(item.stall);cancelAnimationFrame(frame);
  }
  function finish(reason){
    if(current!==item) return;
    cleanup();current=null;
    audio.pause();
    audio.removeAttribute('src');audio.load();
    item.end?.(reason);
    if(reason==='error'&&!item.error) notify('暂时播不了，请重试或查看文字。');
    if(reason==='error') item.error?.();
  }
  function wait(){
    if(current!==item)return;
    item.pending=true;
    clearTimeout(item.wait);clearTimeout(item.stall);
    item.wait=setTimeout(()=>item.state?.('wait'),180);
    item.stall=setTimeout(()=>finish('error'),8000);
  }
  function tick(){
    if(current!==item||audio.paused) return;
    item.tick?.(audio.currentTime,audio.duration);
    frame=requestAnimationFrame(tick);
  }
  audio.onplaying=()=>{
    if(current!==item)return;
    cleanup();item.pending=false;item.state?.('play');tick();
  };
  audio.onwaiting=wait;
  audio.onpause=()=>{
    if(current!==item||audio.ended)return;
    cleanup();item.pending=false;item.state?.('pause');
  };
  audio.onended=()=>finish('done');
  audio.onerror=()=>finish('error');
  audio.preload='auto';
  if(audio.getAttribute("src")!==item.file)audio.src=item.file;
  const rate=item.rate||1;
  audio.defaultPlaybackRate=rate;audio.playbackRate=rate;audio.preservesPitch=true;
  if(item.offset) audio.currentTime=item.offset;
  item.resume=()=>{wait();audio.play().catch(()=>finish('error'))};
  item.resume();
}
function buttonTrack(id,button,file,opts={}){
  const original=button.dataset.original||$('span',button).textContent;
  button.dataset.original=original;
  play({id,file,offset:opts.offset,
    state(s){
      change(button,s==='play'?'pause':'play',s==='play'?'暂停':s==='pause'?'继续':'取消加载');
      opts.state?.(s);
    },
    tick(t,d){if(opts.wave&&d)progress(opts.wave,t/d);opts.tick?.(t,d)},
    end(reason){change(button,'play',original); if(opts.wave)progress(opts.wave,0);opts.end?.(reason)},
    error:opts.error
  });
}

// One mastered track keeps the voices, variable speed, chapter jumps and captions in sync.
const call='I was going to call you, but something came up.';
const later='Can I call you back in ten minutes?';
const phraseMeaning='Something came up，在这里是说「临时有事」。';
const translation='我本来打算给你打电话的，但是临时有点事。';
const dialogue=[
  ['耳机里 · 原速',call],
  ['你说','再听一遍。'],
  ['耳机里 · 重听',call],
  ['你说','慢一点。'],
  ['耳机里 · 慢放',call],
  ['你问','最后三个单词是什么意思？'],
  ['随声听 · 讲解',phraseMeaning],
  ['随声听 · 整句',translation],
  ['耳机里 · 回到原速',call],
  ['你说','下一句。'],
  ['耳机里 · 下一句',later]
];
const demo=$('#demo-start'),dock=$('#demo-panel'),playDemo=$('#cue-play'),bar=$('#timeline');
const jumps=$$('[data-chunk]');
const lastCue=cues.at(-1);
const voiceTour=new Audio('assets/walkthrough.m4a');
voiceTour.preload='auto';
let currentCue=-1,demoReturn=null,fadeTimer,finished=false;
function syncCues(time) {
  const index=Math.min(dialogue.length-1,cues.findLastIndex(t=>time>=t));
  if(currentCue!==index){
    currentCue=index;
    const [who,line]=dialogue[index];
    $('#who').textContent=who;$('#line').textContent=line;
    $('#line').lang=line===call||line===later?'en':'zh-CN';
    fade($('.cue-text'),3);
    const bubble=jumps.findLast(b=>+b.dataset.chunk<=index);
    jumps.forEach(b=>press(b,b===bubble));
    $('.walk').classList.toggle('responding',index===6||index===7);
    $('#cue-next').disabled=index>=dialogue.length-1;
  }
  bar.value=time;
  bar.style.setProperty('--position',Math.min(100,time/lastCue*100)+'%');
  $('#cue-time').textContent=timeLabel(Math.round(time))+' / 0:26';
}
function clearDemo(){
  clearTimeout(fadeTimer);
  const refocus=dock.contains(document.activeElement);
  dock.hidden=true;
  if(refocus)demoReturn?.focus({preventScroll:true});
  currentCue=-1;
  jumps.forEach(b=>press(b,false));
  $('.walk').classList.remove('performing','responding');
  change(demo,'play',finished?'再听一次':'听语音演示');
}
function playScene(from) {
  const active=current?.id==='walk';
  if(from==null && active){play({id:'walk'});return}
  if(!dock.contains(document.activeElement))demoReturn=document.activeElement;
  let start=Math.min(Math.max(from||0,0),lastCue-.03);
  if(active) {
    current.audio.currentTime=start;
    if(current.audio.paused)current.resume();
    syncCues(start);
    return;
  }
  stopSound();
  clearTimeout(fadeTimer);finished=false;dock.hidden=false;
  if(mobile.matches){
    if(demo.contains(document.activeElement)) playDemo.focus({preventScroll:true});
    if(dock.getBoundingClientRect().top<65)dock.scrollIntoView({block:'start',behavior:'instant'});
  }
  currentCue=-1;syncCues(start);
  play({id:'walk',file:'assets/walkthrough.m4a',offset:start,
    tick:syncCues,
    state(s){
      const live=s==='play',key=live?'pause':'play',label=live?'暂停演示':s==='pause'?'继续演示':'取消加载';
      change(demo,key,label);change(playDemo,key,label);
      $('.walk').classList.toggle('performing',live);
    },
    end(reason){
      finished=reason==='done';
      if(!finished){clearDemo();return}
      $('.walk').classList.remove('performing');
      syncCues(lastCue);
      change(demo,'play','再听一次');change(playDemo,'play','重新播放');
      fadeTimer=setTimeout(()=>{if(!dock.contains(document.activeElement)||mobile.matches)clearDemo()},2100);
    },
    error(){notify('语音演示暂时播不了，点「听语音演示」重试。')}
  });
}
demo.onclick=playDemo.onclick=()=>playScene();
jumps.forEach(b=>b.onclick=()=>playScene(cues[Number(b.dataset.chunk)]));
bar.oninput=()=>playScene(+bar.value);
$('#cue-prev').onclick=()=>playScene(cues[Math.max(0,currentCue-1)]);
$('#cue-next').onclick=()=>playScene(cues[Math.min(currentCue+1,dialogue.length-1)]);
function dismissDemo(){if(current?.id==='walk') stopSound();else clearDemo()}
$('#cue-close').onclick=dismissDemo;
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&current?.id==='walk')dismissDemo();
}).observe($('.cover'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dock.hidden&&!$('dialog[open]')&&!document.fullscreenElement)dismissDemo();
});

// Times are in the original audio, independent of playback speed.
const lessons=[
  {file:'call',length:2.10,tail:1.22,en:'I was going to call you, but <mark>something came up.</mark>',zh:translation},
  {file:'later',length:1.74,tail:.90,en:'Can I call you back <mark>in ten minutes?</mark>',zh:'我可以十分钟后给你回电话吗？'},
  {file:'lunch',length:1.30,tail:.55,en:'I’ll be free <mark>after lunch.</mark>',zh:'我午饭后有空。'}
];
const segments=$$('.segments button'),listens=lessons.map(()=>0);
const master=$('#master'),trackWave=$('#listen-wave'),reveal=$('#reveal'),english=$('#transcript');
const lessonBar=$('#lesson-progress'),playState=$('#playstate');
const lessonAudio=new Audio();
let selected=0,speed=1;

// Each highlighted fragment points to the same recording as its player tab.
function drawPracticeMap(){
  const sentences=$('.sentence-strip');
  const picks=segments.map(button=>Number($('span',button).textContent));
  for(let n=1;n<=30;n++){
    const i=picks.indexOf(n);
    const fragment=document.createElement(i<0?'span':'button');
    const level=i>=0?17:6+Math.round(Math.sin(n*1.9)*2+Math.cos(n*.7)*2);
    const lines=[.58,1,.74].map((v,k)=>{
      const h=Math.round(level*v);
      return '<path d="M'+(3+k*4.5)+' '+(19-h)+'v'+(2*h)+'"/>';
    });
    fragment.innerHTML='<svg viewBox="0 0 15 38" preserveAspectRatio="none" aria-hidden="true" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">'+lines.join('')+'</svg>';
    if(i>=0){
      fragment.style.setProperty('--order',i);
      fragment.type='button';
      fragment.dataset.number=n;
      fragment.setAttribute('aria-label','听第 '+n+' 句');
      fragment.setAttribute('aria-controls','listen');
      const label=document.createElement('span');
      const playIcon=document.createElement('i');
      icon(playIcon,'play');
      label.append(playIcon,n);
      fragment.append(label);
      fragment.onclick=()=>selectLesson(i);
    }
    sentences.append(fragment);
  }
  return $$('button',sentences);
}
const fragments=drawPracticeMap();
$('#practice .prose').addEventListener('click',event=>{
  if(!mobile.matches||!event.target.closest('button'))return;
  if($('#sentence').getBoundingClientRect().bottom>innerHeight-12){
    $('.deck-controls').scrollIntoView({block:'end',behavior:reduced.matches?'instant':'smooth'});
  }
});
function transcript(show){
  trackWave.hidden=show;
  english.hidden=$('#meaning').hidden=!show;
  press(reveal,show);
  change(reveal,show?'hide':'eye',show?'收起原文':'显示原文');
  change($('#normal'),'repeat',show?'隐藏原文，原速再听':'再说一遍');
  fade($('#sentence'));
}
function setSpeed(rate){
  speed=rate;press($('#slow'),rate!==1);
  change($('#slow'),'speed',rate!==1?'恢复原速':'慢一点');
}
function positionLesson(t){
  const fraction=t/lessons[selected].length;
  progress(trackWave,fraction);progress(lessonBar,fraction);
  $('#elapsed').textContent=t.toFixed(2);
}
function prepare(i){
  selected=i;
  const {length,en,zh}=lessons[i];
  setSpeed(1);
  segments.forEach((button,n)=>{
    press(button,n===i);press(fragments[n],n===i);
  });
  english.innerHTML=en;english.classList.remove('highlight');
  $('#meaning').textContent=zh;
  $('#duration').textContent=length.toFixed(2)+' 秒';
  playState.textContent='原速';$('#hero-error').hidden=true;
  change($('#next'),'next',i===lessons.length-1?'回到首句':'下一句');
  change($('#explain'),'wave',i===2?'听最后两个词':'听最后三个词');
  draw(trackWave,i,amplitudes);positionLesson(0);transcript(false);
}
function runLesson(tail=false) {
  const {file,length,tail:cut}=lessons[selected];
  stopSound();$('#hero-error').hidden=true;
  if(tail)transcript(true);
  english.classList.toggle('highlight',tail);
  positionLesson(tail?cut:0);
  const rate=speed===1?'原速':'0.8 倍慢放';
  const label=rate+' · '+(tail?'句尾':'第 '+(listens[selected]+1)+' 遍');
  const indicator=$('i',segments[selected]);
  const fragment=fragments[selected];
  play({id:'lesson',audio:lessonAudio,file:'assets/'+file+'.m4a',rate:speed,offset:tail?cut:0,
    state(s){
      change(master,s==='play'?'pause':'play',s==='play'?'暂停':s==='pause'?'继续':'取消加载');
      icon(indicator,s==='play'?'wave':'play');
      fragment.classList.toggle('playing',s==='play');
      playState.textContent=s==='play'?label:s==='pause'?'已暂停':'加载中…';
    },
    tick(t){
      positionLesson(Math.min(t,length));
      english.classList.toggle('highlight',t>=cut);
    },
    end(reason){
      const done=reason==='done';
      if(done&&!tail)listens[selected]++;
      fragment.classList.remove('playing');
      icon(indicator,'play');
      change(master,'play',done?'再听一遍':'播放原声');
      positionLesson(done?length:0);
      playState.textContent=done&&!tail?rate+' · 已听 '+listens[selected]+' 遍':rate;
      english.classList.toggle('highlight',tail&&done);
    },
    error(){
      transcript(true);$('#hero-error').hidden=false;
      $('#hero-error').textContent='原声未能播放。可以先看文字，或点播放重试。';
    }
  });
}
prepare(0);
master.onclick=()=>current?.audio===lessonAudio?play({id:current.id}):runLesson();
reveal.onclick=()=>transcript(english.hidden);
$('#slow').onclick=()=>{setSpeed(speed===1 ? .8 : 1);runLesson()};
function selectLesson(i){
  stopSound();prepare(i);runLesson();
}
segments.forEach((btn,i)=>btn.onclick=()=>selectLesson(i));
const nextLesson=()=>selectLesson((selected+1)%lessons.length);
$('#next').onclick=nextLesson;
$('#explain').onclick=()=>runLesson(true);
$('#normal').onclick=()=>{
  if(!english.hidden){setSpeed(1);transcript(false)}
  runLesson();
};

// The spoken examples and their responses share one media element on mobile.
// Interrupting a cue must never trigger a delayed replay or sentence change.
const spokenCue=$('#spoken-cue'),learner=$('img',spokenCue);
$$('.practice-cues button').forEach(button=>{
  const cue=button.dataset.cue,label=button.textContent;
  function showFrame(t){
    const frame=reduced.matches?0:Math.min(15,Math.floor(t*16));
    learner.style.transform='translate('+(-frame*6.25)+'%,'+(cue==='next'?-50:0)+'%)';
  }
  function cueState(state){
    const playing=state==='play';
    const action={play:'暂停',pause:'继续',wait:'取消加载'}[state]||'试听';
    button.dataset.state=state;
    button.setAttribute('aria-label',action+'口令「'+label+'」');
    icon($('i',button),playing?'pause':'play');
    spokenCue.hidden=state==='idle'||state==='wait';
    if(playing){
      $('strong',spokenCue).textContent=label;
      showFrame(0);
      fade(spokenCue,3);
    }
    if(state!=='idle'){
      change(master,playing?'pause':'play',playing?'暂停':action);
      playState.textContent=playing?'你说「'+label+'」':state==='pause'?'已暂停':'加载中…';
    }
  }
  cueState('idle');
  button.onclick=()=>play({
    id:'practice-'+cue,audio:lessonAudio,file:'assets/cue-'+cue+'.m4a',
    state:cueState,tick:showFrame,
    end(reason){
      cueState('idle');
      if(reason==='done'){
        if(cue==='next')nextLesson();else runLesson();
      }else{
        change(master,'play','播放原声');
        playState.textContent=speed===1?'原速':'0.8 倍慢放';
      }
    }
  });
});

// Each question points to a playable part of the same line. Cue times are
// measured in the four recorded explanations, not in the original sentence.
const prompts=$$('[data-reply]'),read=$('#read-answer'),reply=$('#reply');
const clause=$('#clause'),phrase=$('#phrase');
const replies={
  after:{
    text:reply.textContent,focus:'something came up',clip:'phrase',
    cues:[[0,.48,'but'],[2.28,3.26,'something'],[3.64,4.43,'came'],[4.70,5.20,'up'],[6.90,8.31,'something came up']]
  },
  middle:{
    text:'中间那个词是 came。它和后面的 up 连在一起读，听起来就像一个词。你听，came up。',
    focus:'came',clip:'ask-came',
    cues:[[1.30,2.05,'came'],[3.07,3.50,'up'],[7.12,8.29,'came up']]
  },
  meaning:{
    text:'Something came up 就是「临时有事」。比如，跟朋友约好了却去不了，你可以说，Sorry, something came up.',
    focus:'something came up',clip:'phrase',
    cues:[[0,1.15,'something came up'],[7.32,8.80,'something came up']]
  },
  clause:{
    text:'But something came up 解释了他为什么没打电话。整句话是说，「我本来想给你打电话，可临时有点事。」',
    focus:'but something came up',clip:'call',offset:1.065,
    cues:[[0,1.46,'but something came up']]
  }
};
const words=['but','something','came','up'].map(word=>{
  const span=document.createElement('span');
  span.textContent=word;
  return span;
});
let question='after',spoken='';
function highlightWords(text=''){
  if(spoken===text)return;
  spoken=text;
  const active=text.split(' ');
  words.forEach(word=>word.classList.toggle('spoken',active.includes(word.textContent)));
}
function selectQuestion(key){
  question=key;
  const {text,focus}=replies[key];
  prompts.forEach(btn=>press(btn,btn.dataset.reply===key));
  reply.textContent=text;
  // Keep a single keyboard target for the highlighted word or group of words.
  const target=focus.split(' ');
  phrase.replaceChildren();
  phrase.setAttribute('aria-label','单独听 '+focus);
  clause.replaceChildren();
  words.forEach((word,index)=>{
    const parent=target.includes(word.textContent)?phrase:clause;
    if(parent===phrase&&!phrase.childElementCount){
      if(index)clause.append(' ');
      clause.append(phrase);
    }else if(index)parent.append(' ');
    parent.append(word);
  });
  clause.append('.');
}
function answer(){
  const {cues}=replies[question];
  buttonTrack('reply-'+question,read,'assets/ask-'+question+'.m4a',{
    tick(t,d){
      if(d)progress(read,t/d);
      highlightWords(cues.find(([from,to])=>t>=from&&t<to)?.[2]);
    },
    state(s){if(s!=='play')highlightWords()},
    end(){highlightWords();progress(read,0)}
  });
}
selectQuestion(question);
prompts.forEach(prompt=>prompt.onclick=()=>{
  if(prompt.dataset.reply!==question){
    stopSound();
    selectQuestion(prompt.dataset.reply);
    fade(reply);fade(phrase,2);
  }
  answer();
  const note=$('.note');
  if(mobile.matches&&note.getBoundingClientRect().bottom>innerHeight){
    note.scrollIntoView({block:'end',behavior:reduced.matches?'instant':'smooth'});
  }
});
read.onclick=answer;
$('#replay-line').onclick=()=>buttonTrack('replay-line',$('#replay-line'),'assets/call.m4a',{
  tick(t){highlightWords(t<1.065?'':t<1.22?'but':t<1.58?'something':t<1.83?'came':t<2.01?'up':'')},
  state(s){if(s!=='play')highlightWords()},
  end:()=>highlightWords()
});
phrase.onclick=()=>{
  const {clip,offset}=replies[question];
  play({id:'phrase',file:'assets/'+clip+'.m4a',offset,
    state:s=>phrase.classList.toggle('hearing',s==='play'),
    end:()=>phrase.classList.remove('hearing')
  });
};

// Each sample pairs an existing spoken command with just its reply from the opening demo.
$$('.band').forEach(row=>{
  const {command}=row.dataset;
  const cue={next:9,repeat:1,slow:3}[command];
  const replyAt=cues[cue+1]-cues[cue];
  const button=$('button',row),label=button.textContent.trim();
  const bars=$('.kind-bars',row);
  for(let n=0;n<Number($('b',row).textContent);n++){
    const mark=document.createElement('i');
    mark.style.setProperty('--n',n);
    bars.append(mark);
  }
  const caption=document.createElement('span');
  caption.className='band-caption';
  caption.lang='en';
  caption.textContent=dialogue[cue+1][1];
  bars.after(caption);
  function status(s){
    const playing=s==='play';
    const action={play:'暂停',pause:'继续',wait:'取消加载'}[s]||'试听';
    button.setAttribute('aria-label',action+'语音口令「'+label+'」');
    icon($('i',button),playing?'pause':'play');
  }
  status('idle');
  button.onclick=()=>play({
    id:'say-'+command,file:'assets/say-'+command+'.m4a',
    state:status,
    tick(t,d){
      progress(button,t/d);
      if(t>=replyAt)row.classList.add('listening');
    },
    end(){status('idle');progress(button,0);row.classList.remove('listening')},
    error(){notify('口令演示暂时播不了，请再试一次。')}
  });
});
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&current?.id.startsWith('say-'))stopSound();
}).observe($('#split'));
const examplesByGrade=[
  '听一遍就懂了。',
  '第二遍才听懂。',
  '听完原句，再慢放、听翻译。',
  '听完原句，再重听、慢放、问 AI。'
];
const gradeStory=$('#grade-story');
const marks=$$('.revision-table tbody tr');
marks.forEach((row,index)=>{
  row.onclick=()=>{
    marks.forEach((r,k)=>{r.classList.toggle('chosen',k===index);press($('button',r),k===index)});
    gradeStory.firstElementChild.textContent=examplesByGrade[index];
    gradeStory.lastElementChild.textContent=row.cells[2].textContent+'复习。';
    fade(gradeStory);
  };
  $('button',row).setAttribute('aria-label',[...row.cells].map(c=>c.innerText).join('，')+'，查看示例');
});
const quiz=$('#test-question');
const recall=$('#recall');
recall.onclick=()=>buttonTrack('recall',recall,'assets/call.m4a',{
  end:reason=>{
    if(reason!=='done')return;
    if(quiz.hidden){quiz.hidden=false;fade(quiz)}
    recall.dataset.original='再听一遍';
    change(recall,'play',recall.dataset.original);
  }
});
const choices=$$('.quiz-choices button',quiz);
const result=$('#test-result'),hint=$('#recall-phrase');
choices.forEach((b,k)=>b.onclick=()=>{
  const correct=k===1;
  if(correct&&current?.id==='recall-phrase')stopSound();
  choices.forEach(btn=>press(btn,btn===b));
  hint.hidden=correct;
  $('strong',result).hidden=!correct;
  fade(result);
});
function hintState(state){
  const action={play:'暂停播放',pause:'继续播放',wait:'取消加载'}[state];
  icon($('i',hint),state==='play'?'pause':'play');
  if(action)hint.setAttribute('aria-label',action+' but 后面那三个词');
  else hint.removeAttribute('aria-label');
}
hint.onclick=()=>play({
  id:'recall-phrase',file:'assets/phrase.m4a',state:hintState,
  tick(t,d){if(d)progress(hint,t/d)},
  end(){hintState('idle');progress(hint,0)},
  error(){notify('这三个词暂时播不了，请再试一次。')}
});
const panels=$$('[data-feature]');
function panel(id){
  if($('#'+id).hidden)pauseSound();
  panels.forEach(tab=>{
    const active=tab.dataset.feature===id;
    press(tab,active);$('#'+tab.dataset.feature).hidden=!active;
  });
  $('#inside').dataset.panel=id;
  fade($('#'+id),6);
}
panels.forEach(tab=>tab.onclick=()=>panel(tab.dataset.feature));
$('#inside').dataset.panel='film';

// Walkthrough using the native App screens.
const steps=$$("[data-step]");
draw($('.mag-content .waveform'),0);
const stepScreens=[
  ['blind','隐藏原文的手动精听界面'],
  ['words','原句的时间标记和连读符号'],
  ['marks','听力包示例，Would you 的音变、mind if 的连读和 for a 的弱化']
];
const shot=$('#step-shot');
let step=0,holdSteps=false,lastY=scrollY;
function chooseStep(index,manual=false){
  if(manual) holdSteps=true;
  if(index===step)return;
  if(current?.id==='keyword') stopSound();
  step=index;
  steps.forEach((node,j)=>press(node,index===j));
  shot.src='assets/screens/'+stepScreens[index][0]+'.png';shot.alt=stepScreens[index][1];
  $$('[data-zoom]').forEach((node,j)=>node.hidden=index!==j);
  fade(shot,0);fade($('#magnifier'));
  if(manual&&mobile.matches&&$('#magnifier').getBoundingClientRect().top<83){
    $('.step-stage').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }
}
steps.forEach((btn,i)=>btn.onclick=()=>chooseStep(i,true));
$('#word-play').onclick=()=>buttonTrack('keyword',$('#word-play'),firstLesson,{offset:endStart});
$('#word-target').onclick=()=>$('#word-play').click();
const legends=$$('.legends button');
legends.forEach((btn,i)=>btn.onclick=()=>{
  const reset=btn.getAttribute('aria-pressed')==='true';
  legends.forEach((node,j)=>press(node,!reset&&i===j));
  $$('.phonetic > *').forEach((word,j)=>{
    word.classList.toggle('off',!reset&&i!==j);
    word.classList.toggle('marked',!reset&&i===j);
    if(!reset&&i===j) fade(word,0);
  })
});
$('#again').onclick=()=>buttonTrack('again',$('#again'),firstLesson,{wave:$('.mag-content .waveform')});

const appear=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){
    entry.target.classList.remove('waiting');appear.unobserve(entry.target);
  }
}),{threshold:.18});
$$('[data-appear]').forEach(el=>{ el.classList.add('waiting');appear.observe(el) });
const navLinks=$$('.desktop-nav a');
const navSections=$$('main > section').map(section=>{
  const hash='#'+(section.dataset.nav||section.id);
  return [navLinks.find(link=>link.hash===hash),section];
}).filter(([link])=>link);
const canStick=matchMedia('(min-width:960px) and (min-height:720px)');
let scrolling=false;
function scrolled(){
  scrolling=false;
  if(scrollY>24||scrollY<8) $('.header').classList.toggle('scrolled',scrollY>24);
  const line=innerHeight*.45;
  const position=$('#steps').getBoundingClientRect();
  if(!$('#steps').hidden&&canStick.matches&&!reduced.matches && position.top<line && position.bottom>line && !holdSteps && current?.id!=='keyword'){
    const goal=steps.reduce((n,node,i)=>node.getBoundingClientRect().top<=line?i:n,0);
    chooseStep(goal);
  }
  if(Math.abs(scrollY-lastY)>1)holdSteps=false;
  lastY=scrollY;
  const currentNav=navSections.findLast(([,el])=>el.getBoundingClientRect().top<=Math.min(230,line));
  navLinks.forEach(link=>{
    if(currentNav?.[0]===link && $('#get').getBoundingClientRect().top>180) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll',()=>{if(!scrolling)requestAnimationFrame(scrolled);scrolling=true},{passive:true});
addEventListener('resize',scrolled);scrolled();

const modeButtons=$$('[data-mode]');
modeButtons.forEach((item,i)=>item.onclick=()=>{
  if(item.getAttribute('aria-pressed')==='true') return;
  pauseSound();
  modeButtons.forEach((btn,n)=>press(btn,n===i));
  $('#mode-title').textContent=i?'按顺序，连着听。':'把一句听明白。';
  $('#mode-desc').textContent=i?'把今天的新句按原顺序听一遍。只播原声，不开麦，不改复习安排。':'可以手动重听，也可以开启语音，跟读、提问。';
  $('#mode-shot').src='assets/screens/'+(i?'continuous':'card')+'.png';
  $('#mode-shot').alt=i?'连续练习展示今日新卡的句序和进度':'卡片练习的当前句与今日任务';
  $('#mode-link span').textContent=i?'了解今天会听到哪些句子':'看逐句练习';
  $('#mode-link').onclick=i?()=>openPanel('continuous-info'):()=>visit('#steps');
  $('.mode-panel').classList.toggle('continuous',!!i);
  fade($('.mode-copy'));fade($('#mode-shot'),0);
});
$('#mode-link').onclick=()=>visit('#steps');

// Actual chapter cues, video progress, and closed captions.
const chapterButtons=$$('.chapters button');
const filmHeading=$('#voice-heading'),filmDetail=$('#voice-detail');
const firstHeading=filmHeading.textContent,firstDetail=filmDetail.textContent;
let shownChapter=chapterButtons[0];
const playFilm=$('#film-toggle'), poster=$('#film-start'), seek=$('#film-time');
const textTrack=video.textTracks[0],caption=$('#caption');
let subtitles=true,started=false,dragging=false,playingBeforeSeek=false;
function updateCaption(){
  caption.textContent=textTrack?.activeCues?.[0]?.text||'';
  caption.hidden=!started||!caption.textContent||!subtitles||video.ended;
}
if(textTrack){
  textTrack.mode='hidden';textTrack.oncuechange=updateCaption;
  video.addEventListener('webkitbeginfullscreen',()=>textTrack.mode=subtitles?'showing':'hidden');
  video.addEventListener('webkitendfullscreen',()=>textTrack.mode='hidden');
}
function timeLabel(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function syncVideo(){
  const t=video.currentTime,d=video.duration||Number(seek.max);
  if(!dragging){seek.value=t;seek.max=d}
  $('#film-clock').textContent=timeLabel(t)+' / '+timeLabel(d);
  const active=chapterButtons.findLast(node=>Number(node.dataset.chapter)<=t+.01);
  if(active&&active!==shownChapter){
    press(shownChapter,false);press(active,true);
    shownChapter=active;
    filmHeading.textContent=active.dataset.heading||firstHeading;
    filmDetail.textContent=active.dataset.detail||firstDetail;
    fade(filmHeading,3);fade(filmDetail,3);
  }
  updateCaption();
}
function filmUI(){
  change(playFilm,video.paused?'play':'pause',video.paused?'播放演示':'暂停演示');
  poster.hidden=started&&!video.ended;
  if(video.ended){poster.hidden=false;change(poster,'play','重新播放')}
  syncVideo();
}
function startFilm(){
  stopSound();
  video.play().catch(e=>{
    if(e.name!=='AbortError') notify('无法播放演示，可查看下方文字版。');
  });
}
function toggleFilm(){ if(video.paused)startFilm();else video.pause() }
poster.onclick=playFilm.onclick=video.onclick=toggleFilm;
video.onplay=()=>{started=true;filmUI()};
video.onpause=video.onended=filmUI;
video.ontimeupdate=video.onloadedmetadata=video.onseeked=syncVideo;
chapterButtons.forEach(btn=>btn.onclick=()=>{
  video.currentTime=Number(btn.dataset.chapter);
  if(video.paused)startFilm();
  if(mobile.matches&&video.getBoundingClientRect().top<0){
    $('#stage').scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }
  syncVideo();
});
seek.onpointerdown=()=>{dragging=true;playingBeforeSeek=!video.paused;video.pause()};
seek.oninput=()=>{video.currentTime=Number(seek.value);syncVideo()};
function endScrub(){
  if(!dragging)return;
  dragging=false;if(playingBeforeSeek)startFilm();playingBeforeSeek=false;
}
seek.onchange=seek.onpointercancel=seek.onpointerup=endScrub;
$('#sound').onclick=()=>{
  video.muted=!video.muted;
  change($('#sound'),video.muted?'mute':'sound',video.muted?'打开声音':'静音');
};
$('#cc').onclick=()=>{subtitles=!subtitles;press($('#cc'),subtitles);updateCaption()};
$('#fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else if($('#stage').requestFullscreen) await $('#stage').requestFullscreen();
    else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen();
    else video.controls=true;
  }catch{video.controls=true}
};
document.addEventListener('fullscreenchange',()=>$('#fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏播放'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseSound()});
addEventListener('pagehide',stopSound);

// Only public preview URLs are played, never a downloaded copy of the pack.
const site='https://api.keeline.xyz';
const catalog=site+'/listenfree/decks';
const featured=[
  ['en20-07-rent-deposit','询问房租和押金','基础','house','f88f8650-f4b6-4e8a-9d6b-b7210b2fe9c1',25,153],
  ['en20-05-meetings','会议讨论','中级','briefcase','b29e1683-bed1-471b-8ae4-547522d7fe61',136,131],
  ['en20-17-procrastination','为什么我们总是拖延','进阶','clock','783bc967-dfc6-4666-bb82-479c1d4f4996',55,140]
];
// Pages is static. Use only the three public previews, not a cached catalog total.
function populateCatalog(){
  for (const [id,title,grade,image,version,count,pace] of featured) {
    const card=document.createElement('article');
    card.className='pack '+(image==='clock'?'alarm':image);
    card.innerHTML='<div class="pack-cover"><img loading="lazy" alt="" width="150" height="150"><span></span></div><div class="pack-content"><h3><a><span></span><i data-icon="arrow"></i></a></h3><div class="pack-meta"></div><button><i data-icon="play"></i><span>试听第一句</span></button><p role="status" hidden>暂时播不了，<a>去目录试听</a></p></div>';
    const link=catalog+'/'+encodeURIComponent(id);
    $$('a',card).forEach(a=>{
      a.href=link;
      if(window!==top){a.target='_blank';a.rel='noopener'}
    });
    $('img',card).src='assets/'+image+'.png';
    $('.pack-cover span',card).textContent=grade;
    $('a span',card).textContent=title;
    $('.pack-meta',card).textContent=count+' 句原声 · '+pace+' 词 / 分钟';
    const button=$('button',card);
    button.setAttribute('aria-label','试听第一句 · '+title);
    button.onclick=()=>{
      $('p',card).hidden=true;
      buttonTrack('pack-'+id,button,link+'/releases/'+version+'/preview/0',{
        error:()=>{$('p',card).hidden=false},
        tick:(t,d)=>button.style.setProperty('--listen',d?(t/d)*100+'%':'0%'),
        end:()=>{button.style.removeProperty('--listen');button.setAttribute('aria-label','试听第一句 · '+title)}
      });
    };
    icons(card);$('.pack-grid').append(card);
  }
}
populateCatalog();
// Fixed Doubao recordings give every listener the same pronunciation.
const examples=[
  {file:'assets/practice-train.m4a',question:'我赶上末班车了吗？',line:'I almost missed the last train home.',
    explanation:'almost missed 是差点错过。last train home 指回家的末班车。我差点没赶上回家的末班车。'},
  {file:'assets/practice-time.m4a',question:'来得及吗？',line:'We made it just in time.',
    explanation:'just in time 指刚好赶上。我们刚好赶上了。'},
  {file:'assets/practice-window.m4a',question:'想坐在哪儿？',line:'Save me a seat by the window.',
    explanation:'by the window 指靠窗的位置。帮我留一个靠窗的座位。'}
];
function stopExample(){
  if(current?.id==='example')stopSound();
}
function setupExamples(){
  let example;
  const speak=$('#extra-speak'), en=$('#extra-en'), zh=$('#extra-zh'), txt=$('#extra-text'), info=$('#extra-info'), note=$('#extra-note');
  const label=speak.textContent;
  function choose(i){
    stopExample();example=examples[i];note.textContent='';
    $('#extra-q').textContent=example.question;en.textContent=example.line;zh.textContent=example.explanation;
    en.hidden=zh.hidden=true;txt.textContent='显示原文';info.textContent='看解释';
    $$('[data-extra]').forEach((b,k)=>press(b,k===i));
  }
  $$('[data-extra]').forEach((b,i)=>b.onclick=()=>choose(i));
  txt.onclick=()=>{en.hidden=!en.hidden;txt.textContent=en.hidden?'显示原文':'收起原文'};
  info.onclick=()=>{zh.hidden=!zh.hidden;info.textContent=zh.hidden?'看解释':'收起解释'};
  speak.onclick=()=>{
    if(current?.id==='example')return stopSound();
    note.textContent='';speak.textContent='停止朗读';
    play({id:'example',file:example.file,
      end(){speak.textContent=label},
      error(){
        if(en.hidden)txt.click();
        note.textContent='音频暂时播放不了，请再试一次。';
      }
    });
  };
  choose(0);
}

// On-page destinations and modal alternatives for pages outside the homepage scope.
const sheet=$('#sheet'),menu=$('#mobile'),body=$('#sheet-body');
let lastFocus,closing;
function closePanel(dialog,after){
  if(!dialog?.open)return;
  if(closing)return;
  stopExample();
  const close=()=>{
    closing=null;dialog.close();
    if(dialog===sheet)body.replaceChildren();
    document.documentElement.classList.remove('locked');
    if(!after)lastFocus?.focus({preventScroll:true});
    after?.();
  };
  if(reduced.matches){close();return}
  closing=dialog.animate([{opacity:1},{opacity:0,transform:'translateY(6px)'}],{duration:150,easing:'ease-in'});
  closing.onfinish=close;
}
function openPanel(id){
  pauseSound();lastFocus=document.activeElement;
  const dialog=id==='mobile'?menu:sheet;
  if(dialog===sheet){
    const template=document.getElementById(id);
    $('#sheet-title').textContent=template.dataset.title;
    body.replaceChildren(template.content.cloneNode(true));icons(body);
    if(id==='examples')setupExamples();
    if(id==='pages')setupReading();
    if(id==='install'){
      const copy=$('#copy');
      copy.onclick=async()=>{
        const field=$('input',body);
        try{
          await navigator.clipboard.writeText(field.value);
          copy.textContent='链接已复制';setTimeout(()=>copy.textContent='复制邀请链接',2500);
        }catch{field.hidden=false;field.select();copy.textContent='请选中链接复制'}
      }
    }
    if(id==='commands'){
      const follow=$('#follow');
      follow.onclick=()=>{
        const hidden=$('.chat div[hidden]');
        if(!hidden)return;
        hidden.hidden=false;fade(hidden);
        follow.before(hidden);
        follow.textContent='看下一问';
        if(!$('.chat div[hidden]'))follow.hidden=true;
        hidden.scrollIntoView({block:'nearest',behavior:'instant'});
      };
    }
  }
  document.documentElement.classList.add('locked');
  dialog.showModal();dialog.scrollTop=0;
  $('button[data-close]',dialog).focus({preventScroll:true});
}
$$('[data-open]').forEach(btn=>btn.onclick=()=>openPanel(btn.dataset.open));
for(const dialog of [menu,sheet]){
  dialog.oncancel=e=>{e.preventDefault();closePanel(dialog)};
  $('[data-close]',dialog).onclick=()=>closePanel(dialog);
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel(dialog);
  })
}
mobile.addEventListener('change',()=>{if(!mobile.matches&&menu.open) closePanel(menu)});

function disclose(el,opening){
  const content=$(':scope>div',el);
  content.getAnimations().forEach(a=>a.cancel());
  if(reduced.matches){el.open=opening;return}
  el.open=true;
  const states=[{height:'0px',opacity:0},{height:content.scrollHeight+'px',opacity:1}];
  const animation=content.animate(opening?states:states.reverse(),{duration:opening?200:150,easing:'ease-out'});
  animation.onfinish=()=>el.open=opening;
}
$$('details.disclosure').forEach(el=>$('summary',el).onclick=e=>{e.preventDefault();disclose(el,!el.open)});
function visit(hash,push=true){
  const node=document.getElementById(hash.slice(1));
  if(!node)return;
  if(push&&location.hash!==hash)history.pushState(null,'',hash);
  if(node.matches('details'))node.open=true;
  if(['#steps','#modes','#film'].includes(hash))panel(hash.slice(1));

  const target=hash==='#listen'?master:hash==='#inside'?$('.inside-switch [aria-pressed=true]'):node.matches('details')?$('summary',node):$('h1,h2',node)||node;
  if(!target.matches('summary,button,a'))target.tabIndex=-1;
  const distance=node.getBoundingClientRect().top;
  const behavior=(!push||reduced.matches||Math.abs(distance)>innerHeight*1.4)?'instant':'smooth';
  if(hash!=='#voice'&&hash!=='#top'&&!dock.hidden)dismissDemo();
  if(hash==='#top'||hash==='#voice')scrollTo({top:0,behavior});
  else if(['#steps','#modes','#film'].includes(hash))$('#inside').scrollIntoView({block:'start',behavior});
  else node.scrollIntoView({block:hash==='#listen'?'center':'start',behavior});
  target.focus({preventScroll:true});
  if(hash==='#why'&&!sheet.open)openPanel('pages');
}
document.addEventListener('click',event=>{
  const anchor=event.target.closest('a[href^="#"]');
  if(!anchor||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey)return;
  event.preventDefault();const hash=anchor.hash;
  if(anchor.id==='see-app')panel('film');
  const open=$('dialog[open]');
  if(open)closePanel(open,()=>visit(hash));else visit(hash);
});
addEventListener('popstate',()=>{if(location.hash)visit(location.hash,false)});
if(location.hash)requestAnimationFrame(()=>visit(location.hash,false));

// A responsive reading view is paired with the unmodified original page on demand.
function setupReading(){
  const intro=$('.story-intro',body),readFull=$('#read-full',intro);
  const container=$('.read-pages'),viewport=$('.read-content',container);
  const pages=$$('article',container),photo=$('#source-page',container);
  const prev=$('#back-page',container),next=$('#next-page',container),mode=$('#original-page',container);
  let index=0,original=false,touch;
  function show(n){
    if(n<0||n>=pages.length)return;
    index=n;
    pages.forEach((page,k)=>page.hidden=original||k!==index);
    $('span',prev).textContent=index===0?'返回':'上一页';
    next.disabled=index===pages.length-1;
    $('#page-number').textContent=(index+1)+' / '+pages.length;
    photo.hidden=!original;
    if(original){
      photo.alt='第 '+(index+1)+' 张原图 · '+$('h3',pages[index]).textContent;
      photo.src=pages[index].dataset.source;
    }
    viewport.classList.toggle('original',original);
    viewport.classList.remove('magnify');
    viewport.scrollTo(0,0);
    mode.textContent=original?'阅读版':'看原图';
    press(mode,original);fade(original?photo:pages[index]);
  }
  readFull.onclick=()=>{
    intro.hidden=true;container.hidden=false;sheet.scrollTop=0;
    original=false;show(0);viewport.focus({preventScroll:true});
  };
  prev.onclick=()=>{
    if(index>0)return show(index-1);
    container.hidden=true;intro.hidden=false;
    readFull.focus();fade(intro);
  };
  next.onclick=()=>show(index+1);
  mode.onclick=()=>{original=!original;show(index)};
  photo.onclick=event=>{
    const box=photo.getBoundingClientRect();
    const x=(event.clientX-box.left)/box.width,y=(event.clientY-box.top)/box.height;
    viewport.classList.toggle('magnify');
    viewport.scrollTo(x*photo.clientWidth-viewport.clientWidth/2,y*photo.clientHeight-viewport.clientHeight/2);
  };
  photo.onerror=()=>{original=false;show(index)};
  viewport.addEventListener('touchstart',e=>{
    touch=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  viewport.addEventListener('touchend',e=>{
    if(!touch||viewport.classList.contains('magnify')||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(dy)) show(index+(dx<0?1:-1));
    touch=null;
  },{passive:true});
}
sheet.addEventListener('keydown',event=>{
  if(!$('.read-pages:not([hidden])',body))return;
  if(event.key==='ArrowLeft')$('#back-page').click();
  if(event.key==='ArrowRight')$('#next-page').click();
});
