'use strict';
const $ = id => document.getElementById(id);
const code = { R:'.-.', O:'---', B:'-...', T:'-' };
const letters = Object.keys(code);
const choices = ['BRO','ORT','RTB','BTO'];
const word = 'ROBOT';
let stage, index, answer, heard, busy, audio, generation=0;

function pose(mood) {
  $('rob').src='art/'+mood+'.webp';
  $('radar').className=mood==='rob'?'':mood==='point'?'happy won':'happy';
}
function show(mode) {
  stage=mode;
  heard=false;
  answer='';
  const key=letters[index];
  const learn=mode==='learn', final=mode==='word';
  pose('rob');
  $('score').textContent=index+' / 4';
  $('step').textContent=final?'Word':'Lesson '+(index+1);
  $('speech').textContent=learn ? (index===0?'Hi, I’m Rob. Let’s see how quick you can pick this up.':'Here’s '+key+'. Listen to the rhythm.') :
    final?'Can you decode all five letters? One appears twice.':'Listen, then pick the letter you hear.';
  const marks=learn?[...code[key]].map(c=>c==='.'?'dot':'dash'):[];
  const tiles=final?'TBRO':choices[index];
  $('card').innerHTML=learn?
    '<h2 id="status" class="letter">'+key+'</h2><div class="marks" aria-hidden="true">'+marks.map(c=>'<span class="mark '+c+'"></span>').join('')+'</div><p>'+marks.join(' ')+'</p><button id="play" class="wide"><svg width="19" height="18" viewBox="0 0 19 18" aria-hidden="true" style="vertical-align:middle"><path d="M2 8v2m3-5v8m3-11v14m3-12v10m3-8v6m3-4v2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg> Press to learn</button><button id="next" hidden disabled>Let’s go!</button>':
    '<h2 id="status" aria-live="polite">Press play</h2><p id="help">'+(final?'Listen for the gaps between letters.':'Which letter is it?')+'</p><button id="play" class="round" aria-label="Play signal">▶</button>'+
    (final?'<div class="slots" aria-live="polite"></div>':'')+
    '<div id="tiles">'+[...tiles].map(c=>'<button disabled data-letter="'+c+'">'+c+'</button>').join('')+'</div>'+
    (final?'<div><button id="erase" disabled>Delete</button> <button id="check" disabled>Check</button></div>':'<button hidden id="next">Next →</button>');
  $('play').onclick=play;
  if(final){
    $('erase').onclick=()=>{answer=answer.slice(0,-1);update()};
    $('check').onclick=()=>{
      if(answer===word) return win();
      $('speech').textContent='Not quite. Replay the signal and try again.';
      answer='';
      update();
      $('play').focus();
    };
  }else $('next').onclick=()=>{
    if(learn) show('guess');
    else show(++index===4?'word':'learn');
    $('play').focus();
  };
  document.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>pick(b));
  update();
}
function update(){
  $('play').disabled=busy;
  if(stage==='learn'){
    $('next').hidden=!heard;
    $('next').disabled=busy||!heard;
  }
  if(stage==='word'){
    document.querySelector('.slots').innerHTML=[...answer.padEnd(5,'·')].map(c=>'<span>'+c+'</span>').join('');
    $('check').disabled=busy||answer.length!==5;
    $('erase').disabled=busy||!answer;
  }
  document.querySelectorAll('[data-letter]').forEach(b=>b.disabled=busy||!heard||answer.length===5);
}
function pick(b){
  if(stage==='word'){
    answer+=b.dataset.letter;
    update();
    if(answer.length===5) $('check').focus();
    return;
  }
  if(b.dataset.letter!==letters[index]){
    b.classList.add('wrong');
    $('speech').textContent='Try again. Tap replay if you need another listen.';
    $('status').textContent='Not quite';
    return;
  }
  stage='right';
  pose('happy');
  b.className='correct';
  $('speech').textContent='So good!';
  $('status').textContent='That’s it!';
  $('status').className='good';
  $('score').textContent=(index+1)+' / 4';
  $('help').textContent=letters[index]+' is yours.';
  document.querySelectorAll('[data-letter],#play').forEach(btn=>btn.disabled=true);
  $('next').hidden=false;
  $('next').focus();
}
function win(){
  stage='win';
  pose('point');
  $('step').textContent='Solved!';
  $('speech').textContent='ROBOT! You cracked it! Come play the full game with me.';
  $('card').innerHTML='<a id="download" href="https://apps.apple.com/app/apple-store/id6819235842?pt=128552694&amp;ct=DotBot%20Website&amp;mt=8" aria-label="Download DotBot on the App Store"><img src="/assets/app-store-badge.svg" alt="Download on the App Store" width="160" height="53"></a><h2 id="status" class="good">ROBOT</h2><button id="restart">Play again</button>';
  $('restart').onclick=()=>{index=0;show('learn');$('play').focus()};
  $('download').focus();
}
async function play(){
  if(busy) return;
  busy=true;
  update();
  const run=++generation;
  try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    let timer;
    try {
      await Promise.race([audio.resume(), new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error('Audio startup timeout')),3000);
      })]);
    } finally { clearTimeout(timer); }
    if(run!==generation)return;
    const sequence=stage==='word'?word:letters[index];
    const marks=document.querySelectorAll('.mark');
    const pulses=[];
    const unit=.11;
    let t=audio.currentTime+.06;
    for(const c of sequence){
      for(const pulse of code[c]){
        const end=t+(pulse==='.'?unit:3*unit);
        const osc=audio.createOscillator(), volume=audio.createGain();
        osc.frequency.value=700;
        volume.gain.setValueAtTime(0,t);
        volume.gain.linearRampToValueAtTime(.15,t+.006);
        volume.gain.setValueAtTime(.15,end-.006);
        volume.gain.linearRampToValueAtTime(0,end);
        osc.connect(volume).connect(audio.destination);
        osc.start(t);
        osc.stop(end);
        pulses.push([t,end]);
        t=end+unit;
      }
      t+=2*unit;
    }
    if(stage!=='learn') $('status').textContent='Listening…';
    const animate=()=>{
      if(run!==generation)return;
      const now=audio.currentTime;
      const active=pulses.findIndex(([start,end])=>now>=start&&now<end);
      marks.forEach((m,i)=>m.classList.toggle('on',i===active));
      if(now<t-3*unit)return requestAnimationFrame(animate);
      heard=true;
      busy=false;
      update();
      if(stage==='learn'){
        $('speech').textContent='Listen again or tap Let’s go!';
        $('play').textContent='↻ Replay';
      }else{
        $('status').textContent='What did you hear?';
        $('play').textContent='↻';
        $('play').setAttribute('aria-label','Replay signal');
      }
      if(document.activeElement!==$('back')) $('play').focus({preventScroll:true});
    };
    animate();
  }catch{
    if(run!==generation)return;
    generation++;
    audio?.close().catch(()=>{});
    audio=null;
    busy=false;
    update();
    $('speech').textContent='Sound unavailable. Enable audio and tap play again.';
  }
}
function stopSignal(){
  generation++;
  audio?.close().catch(()=>{});
  audio=null;
  if(!busy)return;
  busy=false;
  document.querySelectorAll('.mark.on').forEach(mark=>mark.classList.remove('on'));
  if(stage!=='learn') $('status').textContent=heard?'What did you hear?':'Press play';
  update();
}
$('back').addEventListener('click',event=>{
  if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey) stopSignal();
});
window.addEventListener('pagehide',stopSignal);
index=0;
show('learn');
