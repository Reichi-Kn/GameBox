// 単体HTMLのゲームを独立した文書で起動し、GameBoxのCSS・JSとの干渉を防ぐ。
export function mountEmbeddedGame(root, context, {url,title}){
  const frame=document.createElement('iframe');
  frame.className='embedded-game';
  frame.title=title;
  frame.src=url.href;
  const onMessage=event=>{
    if(event.source!==frame.contentWindow||event.origin!==url.origin)return;
    const result=event.data;
    if(result?.type==='gamebox:result'&&typeof result.summary==='string'&&result.summary.length>0&&result.summary.length<=200){
      // 対戦ゲームでは勝敗を記録し、点数は意味を持たない。
      context.finish(0,result.summary);
    }
  };
  window.addEventListener('message',onMessage);
  root.append(frame);
  return ()=>{window.removeEventListener('message',onMessage);frame.remove();};
}
