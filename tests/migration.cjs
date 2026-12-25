// Serve the previous release and V0.8.2 files in succession on exactly the same local URL.
module.exports=async({assert,ev,cdp,click,viewport,sleep,errors,checks,until,screenshot,serveLatest})=>{
  await viewport(1280,800,false);
  const address=await ev('location.href');
  const previous=await ev('document.title.includes("V0.8.1")?"V0.8.1":document.title.includes("V0.8 ")?"V0.8":document.title.includes("V0.7.2")?"V0.7.2":document.title.includes("V0.7.1")?"V0.7.1":document.title.includes("V0.7 ")?"V0.7":document.title.includes("V0.6")?"V0.6":document.title.includes("V0.5")?"V0.5":document.title.includes("V0.4")?"V0.4":document.title.includes("V0.3")?"V0.3":""');
  assert.ok(previous);
  await ev('('+function(){
    selectVenue('beat');
    for(const team of [FROG,OTTER]){
      start(team,'beat');
      game.winner=FROG;game.score.frog=2;
      game.marks=[{team:FROG,at:30,metric:18,painted:47},{team:FROG,at:60,metric:22,painted:57}];
      finishMatch();
      pinPhoto(result);
      openScreen('home');
    }
    chooseSkin('berry');profile.equipped='dance';
    if(profile.date)profile.date={plays:9,wins:4,stars:2,longest:631};
    if(profile.breeze)profile.breeze={seen:['milk','mint','berry'],last:'berry'};
    if(profile.pantry){
      for(const id of recipeKeys){
        const g=new WokRound(id);
        while(!g.done){g.start();g.step(g.recipe.heat*g.target/100);g.flip();g.step(.7);}
        g.serve(profile.pantry);
      }
      profile.pantry.packed='rings';
      profile.duet={plays:7,frog:4,chef:2};
    }
    saveProfile();
    return true;
  }.toString()+')()');
  const read='JSON.stringify([profile.matches,profile.wins,profile.rolls,profile.sides,profile.owned.slice().sort(),profile.wearing,profile.badges,profile.equipped,profile.map,getAlbum()])';
  const before=await ev(read);
  const pier=previous.startsWith('V0.8')?await ev('profile.breeze'):{seen:[],last:''};
  const kitchen=(previous.startsWith('V0.8')||previous.startsWith('V0.7'))?await ev('JSON.stringify([profile.pantry,profile.duet])'):null;
  if(kitchen)assert.equal(await ev('packedMeal(profile)'),'rings');
  assert.equal(await ev('profile.matches'),2);assert.equal(await ev('getAlbum().length'),2);
  assert.equal(await ev('profile.wearing.frog'),'berry');
  await click('#home .gallery-open',false);await until('dialog==="gallery"');
  const book=previous!=='V0.3'?await ev('JSON.stringify(loadProfile().training)'):null;
  await screenshot(previous.toLowerCase().replace('.','')+'-album');
  serveLatest();
  await cdp('Page.reload',{ignoreCache:true});
  await until('document.title.includes("V0.8.2")&&typeof ART!=="undefined"&&Object.values(ART).length===5&&Object.values(ART).every(img=>img.naturalWidth===1774)');
  assert.equal(await ev('location.href'),address);
  assert.equal(await ev(read),before);
  assert.equal(await ev('profile.training.xp'),14);
  assert.deepEqual(await ev('profile.breeze'),pier);
  if(kitchen)assert.equal(await ev('JSON.stringify([profile.pantry,profile.duet])'),kitchen);
  assert.deepEqual(await ev('profile.date'),['V0.6','V0.7','V0.7.1','V0.7.2','V0.8','V0.8.1'].includes(previous)?{plays:9,wins:4,stars:2,longest:631}:{plays:0,wins:0,stars:0,longest:0});
  assert.equal(await ev('profile.training.puddings'),3);
  await click('#home .gallery-open',false);await until('dialog==="gallery"');
  await click('[data-do=photo-next]',false);
  await until('ui.dialog.dataset.photo==="1"');
  if(book)assert.equal(await ev('JSON.stringify(profile.training)'),book);
  await screenshot('v082-album');
  await click('[data-do=close]',false);await click('#home .toolbox .train-open',false);
  await click('#snack',false);await until('profile.training.xp===18');
  await cdp('Page.reload',{ignoreCache:true});
  await until('typeof profile!=="undefined"&&profile.training?.xp===18&&!dialog');
  await sleep(150);
  assert.equal(await ev(read),before);
  assert.equal(await ev('profile.training.puddings'),2);
  if(kitchen)assert.equal(await ev('JSON.stringify([profile.pantry,profile.duet])'),kitchen);
  checks.migration=await ev('({version:document.title,previousMatches:profile.matches,previousWins:profile.wins,photos:getAlbum().length,skin:profile.wearing.frog,xpAfterSnack:profile.training.xp,level:levelOf(profile.training)})');
  assert.deepEqual(errors,[]);
  assert.deepEqual(await ev('profile.breeze'),pier);
  checks.migration.from=previous;
  checks.migration.beach=pier;
  if(kitchen)checks.migration.kitchen=JSON.parse(kitchen);
  console.log('Same URL '+previous+' → V0.8.2 passed. Two pictures, currency, palette, stickers, team counts, selected venue and XP after a second reload verified.');
};
