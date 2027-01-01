// Whether a meaning fits two lines of the narrowest reading: 204 px, in Arimo at 15 px. The widths are those of its letters, in
// thousandths of the size. The page test measures the same in a browser.
const WIDTHS={' ':278,'!':278,'"':355,"'":191,'“':333,'”':333,'’':222,'(':333,')':333,'+':584,'×':584,',':278,'-':333,'–':556,'.':278,'/':278,':':278,';':278,'?':556,
  A:667,B:667,C:722,D:722,E:667,F:611,G:778,H:722,I:278,J:500,K:667,L:556,M:833,N:722,O:778,P:667,Q:778,R:722,S:667,T:611,U:722,V:667,W:944,X:667,Y:667,Z:611,
  f:278,i:222,j:222,k:500,l:222,m:833,r:333,s:500,t:278,v:500,w:722,x:500,y:500,z:500,c:500};
const width=text=>[...text].reduce((n,c)=>n+(WIDTHS[c]??(/[\u17b7-\u17bd\u17c6\u17c9-\u17d3]/.test(c)?150:/[\u1780-\u17ff]/.test(c)?900:556)),0)*15/1000;
export function fits(text,room=202){
  let lines=1,used=0;
  for(const word of text.split(' ')){
    const w=width(word);
    if(w>room)return false;
    if(used&&used+width(' ')+w>room){lines++;used=w}
    else used+=(used?width(' '):0)+w;
  }
  return lines<=2;
}
