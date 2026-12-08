async function main(){
  const r = await fetch('https://saqi-blond.vercel.app/plots/zone-1');
  const t = await r.text();
  console.log('Status:', r.status);
  console.log('Page length:', t.length);
  
  // Look for the actual error digest/message in RSC payload
  const digestMatch = t.match(/"digest":"([^"]+)"/);
  if(digestMatch) console.log('Digest:', digestMatch[1]);
  
  // Look for any string that looks like an error message
  const lines = t.split('\\n');
  for(const line of lines){
    if(line.includes('Error') || line.includes('error') || line.includes('Exception') || line.includes('TypeError') || line.includes('ReferenceError') || line.includes('SyntaxError')){
      if(line.length < 500){
        console.log('LINE:', line.substring(0, 300));
      }
    }
  }
  
  // Look for "notFound" or 404
  if(t.includes('404') || t.includes('notFound')) {
    console.log('Contains 404/notFound');
  }
  
  // Try to find the actual error message
  const errPatterns = [
    /"error":"([^"]{0,200})"/,
    /"message":"([^"]{0,200})"/,
    /"digest":"([^"]{0,200})"/,
  ];
  for(const pat of errPatterns){
    const m = t.match(pat);
    if(m) console.log('PATTERN MATCH:', m[0].substring(0, 200));
  }
}
main().catch(e=>console.error('ERR',e.message));
