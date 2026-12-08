(() => {
 const $=id=>document.getElementById(id); const configured=window.SUPABASE_URL?.startsWith('https://')&&!window.SUPABASE_URL.includes('PASTE_')&&window.SUPABASE_PUBLISHABLE_KEY&&!window.SUPABASE_PUBLISHABLE_KEY.includes('PASTE_');
 const db=configured&&window.supabase?window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY):null;
 let user=null,profile=null,authMode='login',itemType='projects'; $('year').textContent=new Date().getFullYear();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const say=(id,msg)=>$(id).textContent=msg; const admin=()=>profile&&['owner','admin'].includes(profile.role)&&!profile.is_banned;
 function configWarning(){if(!db){$('projectsGrid').innerHTML='<div class="empty">כדי להפעיל את האתר, יש להגדיר את פרטי Supabase בקובץ config.js ולהריץ את קובץ SQL המצורף.</div>';}}
 async function refreshAccount(){if(!db){$('account').innerHTML='<button class="btn" id="openAuth">התחברות</button>';return bindAuthButton()}const {data:{user:u}}=await db.auth.getUser();user=u;if(user){const {data:p}=await db.from('profiles').select('id,username,role,is_banned').eq('id',user.id).maybeSingle();profile=p;if(profile?.is_banned){await db.auth.signOut();user=null;profile=null;alert('החשבון חסום.');}}else profile=null;$('account').innerHTML=user?`<span class="muted">${esc(profile?.username||user.email)}</span> <button class="btn" id="logout">יציאה</button>`:'<button class="btn" id="openAuth">התחברות</button>';$('logout')?.addEventListener('click',async()=>{await db.auth.signOut();await refreshAccount();await loadAll()});bindAuthButton();document.body.classList.toggle('is-admin',!!admin());}
 function bindAuthButton(){$('openAuth')?.addEventListener('click',()=>{if(!db){alert('קודם צריך להגדיר Supabase בקובץ config.js ולהריץ SQL.');return}$('authDialog').showModal()})}
 $('toggleAuth').onclick=()=>{authMode=authMode==='login'?'signup':'login';$('authTitle').textContent=authMode==='login'?'התחברות':'פתיחת חשבון';$('authSubmit').textContent=authMode==='login'?'התחברות':'הרשמה';$('username').style.display=authMode==='login'?'none':'block';$('toggleAuth').textContent=authMode==='login'?'אין לך חשבון? הרשמה':'כבר יש לך חשבון? התחברות'};
$('authSubmit').onclick=async()=>{
  if(!db)return;

  const email=$('email').value.trim();
  const password=$('password').value;
  const username=$('username').value.trim().toLowerCase();

  say('authMsg','');

  if(authMode==='signup'){
    if(!username){
      say('authMsg','Please choose a username.');
      return;
    }

    if(!/^[a-z0-9_.-]{3,20}$/.test(username)){
      say('authMsg','Username must be 3–20 characters and use only letters, numbers, _ . -');
      return;
    }

    const {data:existing,error:checkError}=await db
      .from('profiles')
      .select('id')
      .ilike('username',username)
      .limit(1);

    if(checkError){
      say('authMsg','Could not check username. Please try again.');
      return;
    }

    if(existing?.length){
      say('authMsg','Username is already taken. Please choose another.');
      return;
    }

    const result=await db.auth.signUp({
      email,
      password,
      options:{data:{username}}
    });

    if(result.error){
      const msg=result.error.message.toLowerCase();
      say('authMsg',
        msg.includes('duplicate') || msg.includes('unique')
        ? 'Username is already taken.'
        : result.error.message
      );
      return;
    }

    say('authMsg','Registration successful! Check your email to confirm.');
  }else{
    const result=await db.auth.signInWithPassword({email,password});

    if(result.error){
      say('authMsg',result.error.message);
      return;
    }

    say('authMsg','Login successful!');
    $('authDialog').close();
    await refreshAccount();
    await loadAll();
  }
}; async function loadTable(table,target,kind){if(!db)return;const {data,error}=await db.from(table).select('*').order('created_at',{ascending:false});if(error){$(target).innerHTML='<div class="empty">לא ניתן לטעון כרגע. בדקו שהרצתם את קובץ SQL.</div>';return}$(target).innerHTML=data?.length?data.map(x=>`<article class="tile"><h3>${esc(x.title||x.name||'ללא כותרת')}</h3><p>${esc(x.description||'')}</p>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">פתיחת קישור ↗</a>`:''}${admin()?`<button class="delete" data-delete="${kind}" data-id="${esc(x.id)}" title="מחיקה">מחק</button>`:''}</article>`).join(''):'<div class="empty">עדיין אין כאן תוכן. אפשר להוסיף פריט חדש בהמשך.</div>';$(target).querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteItem(b.dataset.delete,b.dataset.id));}
 async function loadPosts(){if(!db)return;const {data,error}=await db.from('community_posts').select('id,body,created_at,author_id,profiles(username)').order('created_at',{ascending:false}).limit(50);if(error){$('posts').innerHTML='<div class="empty">לא ניתן לטעון הודעות.</div>';return}$('posts').innerHTML=data?.length?data.map(p=>`<article class="post"><small>${esc(p.profiles?.username||'משתמש')} · ${new Date(p.created_at).toLocaleString('he-IL')}</small><p>${esc(p.body)}</p>${admin()||user?.id===p.author_id?`<button class="linkbtn" data-post-delete="${esc(p.id)}">מחיקה</button>`:''}</article>`).join(''):'<div class="empty">אין הודעות עדיין.</div>';$('posts').querySelectorAll('[data-post-delete]').forEach(b=>b.onclick=async()=>{const {error}=await db.from('community_posts').delete().eq('id',b.dataset.postDelete);if(error)alert(error.message);else loadPosts()})}
 async function loadAll(){if(!db){configWarning();return}await Promise.all([loadTable('projects','projectsGrid','projects'),loadTable('site_links','linksGrid','links'),loadPosts()]);document.body.classList.toggle('is-admin',!!admin())}
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{if(!admin())return;itemType=b.dataset.add;$('itemTitle').textContent=itemType==='projects'?'פרויקט חדש':'אתר חדש';$('itemName').value='';$('itemUrl').value='';$('itemDesc').value='';say('itemMsg','');$('itemDialog').showModal()});
 $('saveItem').onclick=async()=>{if(!admin())return;const title=$('itemName').value.trim(),url=$('itemUrl').value.trim(),description=$('itemDesc').value.trim();if(!title){say('itemMsg','צריך להוסיף כותרת.');return}const table=itemType==='projects'?'projects':'site_links';const {error}=await db.from(table).insert({title,url:url||null,description,created_by:user.id});if(error){say('itemMsg',error.message);return}$('itemDialog').close();await loadAll()};
 async function deleteItem(type,id){if(!admin()||!confirm('למחוק את הפריט?'))return;const {error}=await db.from(type==='projects'?'projects':'site_links').delete().eq('id',id);if(error)alert(error.message);else loadAll()}
 $('sendPost').onclick=async()=>{if(!user){alert('צריך להתחבר כדי לפרסם.');return}const body=$('postText').value.trim();if(!body)return;const {error}=await db.from('community_posts').insert({body,author_id:user.id});if(error)alert(error.message);else{$('postText').value='';loadPosts()}};
 (async()=>{if(db){await refreshAccount();await loadAll();db.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    setTimeout(async () => {
      const newPassword = prompt('Enter your new password:');

      if (!newPassword) {
        alert('Password reset cancelled.');
        return;
      }

      if (newPassword.length < 8) {
        alert('Password must contain at least 8 characters.');
        return;
      }

      const { error } = await db.auth.updateUser({
        password: newPassword
      });

      if (error) {
        alert('Password update failed: ' + error.message);
        return;
      }

      alert('Password updated successfully! You can now log in.');
      await db.auth.signOut();
      await refreshAccount();
    }, 100);
  }

  setTimeout(async () => {
    await refreshAccount();
    await loadAll();
  }, 0);
});}else configWarning()})();
})();
