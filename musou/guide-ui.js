// A guide uses action tokens, even when the pilot is playing on a pad or phone.
// The field overlay and full list share both the bindings and the move text.
import {translateField} from './korean-field.js';
import {unitSprite} from './insignia.js';

const controls = {
  keyboard: {J:'J', K:'K', B:'Shift', U:'Space', S:'I'},
  pad:      {J:'X', K:'Y', B:'B', U:'A', S:'RB'},
  touch:    {J:'공격', K:'차지', B:'부스트', U:'점프', S:'SP'},
};
const hints = {
  keyboard:'J는 좌클릭, K는 우클릭으로도 입력할 수 있습니다.',
  pad:'B 대신 LB, RB 대신 RT를 눌러도 됩니다.',
  touch:'화면의 조작 버튼을 순서대로 누르세요.',
};

export function controlMode(game) {
  return game.input.usingPad && game.input.pad ? 'pad' : game.isTouch ? 'touch' : 'keyboard';
}

function element(tag, className, text) {
  const el=document.createElement(tag);
  el.className=className;
  if(text)el.textContent=text;
  return el;
}

export function moveRow([keys, description, id], mode) {
  const map=controls[mode];
  const row=element('div','gd-row');
  row.dataset.move=id;
  const sequence=element('div','gd-sequence');
  for(const path of keys.split(/\s*\/\s*/)){
    if(sequence.childElementCount)sequence.append(element('span','gd-or','또는'));
    const line=element('span','gd-k');
    for(const token of path.split(/\s+/)){
      if(!map[token]){
        line.append(element('span','gd-modifier',token));
        continue;
      }
      const key=element('b','',map[token]);
      key.dataset.t=token;
      line.append(key);
      row.dataset.end=token;
    }
    sequence.append(line);
  }
  let ko=translateField(description) || description;
  if(mode==='touch')ko=ko.replace(/\bJ로/g,'공격으로').replace(/\bJ를/g,'공격을');
  const text=ko.replace(/\b(J|K|Space|Shift|I)\b/g,key=>map[{Space:'U',Shift:'B',I:'S'}[key] || key]);
  row.append(sequence,element('span','gd-v',text));
  return row;
}

function group([keys]){
  if(/\bS\b/.test(keys))return '필살기';
  if(keys.startsWith('U'))return '공중 공격';
  if(keys.startsWith('B'))return '돌진 공격';
  return '기본 공격과 연계';
}

export class MoveBook {
  constructor(game) {
    const standalone=!game;
    this.game=game;
    const dialog=this.dialog=element(standalone?'main':'dialog','move-book');
    dialog.setAttribute('aria-labelledby','book-suit');
    dialog.innerHTML=`
      <header>
        <img alt="">
        <div><small>콤보와 필살기</small><h2 id="book-suit"></h2></div>
        <button type="button" class="book-close">닫기</button>
      </header>
      <div class="book-body" tabindex="0">
        <div class="book-modes" role="group" aria-label="조작 방식">
          <button type="button" data-mode="keyboard">키보드</button>
          <button type="button" data-mode="pad">게임패드</button>
          <button type="button" data-mode="touch">터치</button>
        </div>
        <p></p>
        <div class="book-rows"></div>
      </div>`;
    document.getElementById('app').append(dialog);
    this.body=dialog.querySelector('.book-body');
    const close=dialog.querySelector('.book-close');
    if(standalone)close.remove();
    else close.onclick=()=>dialog.close();
    for(const button of dialog.querySelectorAll('[data-mode]')){
      button.onclick=()=>this.render(button.dataset.mode);
    }
    if(standalone)return;
    // Esc closes this list without also leaving selection or resuming a sortie.
    dialog.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(event.code==='KeyC'||event.code==='Backspace')dialog.close();
      else if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.code)){
        this.body.focus({preventScroll:true});
      }
    });
  }
  open(info,mode=this.game?controlMode(this.game):this.mode??'keyboard') {
    this.info=info;
    this.dialog.querySelector('img').src=unitSprite(info.id);
    this.dialog.querySelector('h2').textContent=info.unit;
    this.render(mode);
    this.body.scrollTop=0;
    if(!this.game)return;
    this.dialog.showModal();
    this.body.focus();
  }
  render(mode) {
    this.mode=mode;
    for(const button of this.dialog.querySelectorAll('[data-mode]')){
      button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    }
    const key=controls[mode];
    const charge=this.info.guide.some(row=>row[2]==='CS');
    this.dialog.querySelector('p').textContent=hints[mode]+
      (charge?' 기본 공격 1~5회 뒤 '+key.K+' 버튼을 길게 누르면 연계 후 충전 공격이 이어집니다.':'');
    const list=this.dialog.querySelector('.book-rows');
    list.replaceChildren();
    const groups=new Map();
    for(const row of this.info.guide){
      const title=group(row);
      if(!groups.has(title))groups.set(title,[]);
      groups.get(title).push(row);
    }
    for(const [title,rows] of groups){
      list.append(element('h3','',title==='필살기'?'필살기 · SP 1칸 이상':title));
      for(const row of rows)list.append(moveRow(row,mode));
    }
  }
}
