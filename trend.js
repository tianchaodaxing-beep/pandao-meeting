function trend(host,points,select,active){
  const {h,clear}=Pandao;
  const width=Math.max(270,host.clientWidth), H=205, end=width-28;
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 "+width+" "+H);
  const tip=h("div",{class:"tip",hidden:true});
  clear(host).append(svg,tip);
  function el(type,props,label){
    const e=document.createElementNS(svg.namespaceURI,type);
    for(const [k,v] of Object.entries(props))e.setAttribute(k,v);
    if(label!=null)e.textContent=label;
    svg.append(e);return e;
  }
  const scale=4*Math.ceil(Math.max(1,...points.map(p=>p.late))/4);
  const x=i=>points.length===1?width/2:43+(end-43)*i/(points.length-1);
  const y=v=>167-v*148;
  for(let k=0;k<=4;k++){
    const cy=y(k/4);
    el("line",{x1:43,x2:end,y1:cy,y2:cy,stroke:"#e4eaf4","stroke-dasharray":"4 4"});
    el("text",{x:32,y:cy+4,"text-anchor":"end"},k*25+"%");
    el("text",{x:end+9,y:cy+4},k*scale/4);
  }
  const fill=el("linearGradient",{id:"mist",x1:0,y1:0,x2:0,y2:1});
  for(const offset of [0,1])fill.append(el("stop",{offset,"stop-color":"#2563eb","stop-opacity":offset?0:.16}));
  for(const [key,max,color] of [["rate",100,"#2563eb"],["late",scale,"#f47956"]]){
    let path="",prev,start;
    function finish(){
      if(!prev)return;
      if(key==="rate")el("path",{d:path+" L"+prev[0]+",167 L"+start+",167 Z",fill:"url(#mist)"});
      el("path",{d:path,fill:"none",stroke:color,"stroke-width":2.8});
      prev=null;
    }
    points.forEach((p,i)=>{
      if(p[key]==null){finish();return}
      const a=x(i),b=y(p[key]/max);
      if(!prev){start=a;path="M"+[a,b]}
      else {
        const mid=(a+prev[0])/2;
        path+=" C"+[mid,prev[1],mid,b,a,b];
      }
      prev=[a,b];
    });
    finish();
    points.forEach((p,i)=>{
      if(p[key]==null)return;
      const cx=x(i),cy=y(p[key]/max);
      el("circle",{cx,cy,r:i===active?5:4,stroke:color,"stroke-width":2.4,fill:"white"});
      if(key==="rate"&&i===points.length-1)
        el("text",{x:cx-5,y:cy-10,fill:color,"text-anchor":"end","font-weight":700},p.rate+"%");
    });
  }
  const v=el("line",{y1:10,y2:170}),u=el("line",{x1:43,x2:end});
  function hide(){tip.hidden=true;v.style.display=u.style.display="none"}
  hide();
  points.forEach((p,i)=>{
    const label=el("text",{x:x(i),y:194,"text-anchor":"middle"},p.date.slice(5).replace("-","/"));
    if(i===active)label.style.cssText="fill:#2563eb;font-weight:700";
    const left=i?(x(i-1)+x(i))/2:0;
    const hit=el("rect",{x:left,y:0,width:(i===points.length-1?width:(x(i+1)+x(i))/2)-left,height:H,fill:"transparent",tabindex:0,role:"button","aria-label":p.date});
    hit.onpointermove=hit.onfocus=e=>{
      const cy=e.clientY?Math.min(167,Math.max(15,e.clientY-svg.getBoundingClientRect().top)):p.rate==null?y(p.late/scale):y(p.rate/100);
      v.setAttribute("x1",x(i));v.setAttribute("x2",x(i));
      u.setAttribute("y1",cy);u.setAttribute("y2",cy);
      u.style.cssText=v.style.cssText="stroke:#8395b4;stroke-dasharray:4 3;pointer-events:none";
      tip.hidden=false;
      tip.style.left=Math.max(0,Math.min(width-235,x(i)+(x(i)>width/2?-240:12)))+"px";
      tip.textContent=p.date+"\n按期闭环率 "+(p.rate==null?"—":p.rate+"%")+"   逾期未完 "+p.late+" 项\n新增 "+p.added+"   完成 "+p.done+"   延期 "+p.delayed;
    };
    hit.onblur=hide;
    hit.onclick=()=>select(i);
    hit.onkeydown=e=>{if(e.key==="Enter")select(i)};
  });
  svg.onpointerleave=hide;
}
