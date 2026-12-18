(() => {
  'use strict';
  const grid = document.querySelector('#virtual-office');
  // Avatar center X and foot Y in percent. The desktop hides the legs.
  const seats = {
    amal:[41,71], aya:[41,70], diego:[41,72], fumi:[40,71], hazuki:[41,70],
    mei:[41,71], minju:[40,72], minori:[41,71], nagi:[41,72], noah:[41,71],
    rena:[41,72], ritsu:[41,71], takumi:[41,71], urara:[42,71], yui:[41,70]
  };
  const aliases = {ノア:'noah', アマル:'amal', マリナ:'nagi', marina:'nagi'};
  const priority = {working:0, idle:1, waiting:2, blocked:3};
  const labels = {working:'作業中', idle:'待機', waiting:'待ち', blocked:'ブロック'};
  grid.onclick = () => {
    grid.setAttribute('aria-pressed', String(grid.classList.toggle('paused')));
  };

  let previous;
  window.updateVirtualOffice = rows => {
    const members = new Map();
    for (const row of rows) {
      const slug = String(row.slug).toLowerCase();
      const id = Object.hasOwn(seats, slug) ? slug : aliases[slug] || aliases[row.name];
      if (!Object.hasOwn(seats, id)) continue;
      members.set(id, {id, name:row.name || id, status:row.hasRow === false ? null : row.status});
    }
    const selected = [...members.values()]
      .sort((a,b) => (priority[a.status] ?? 4) - (priority[b.status] ?? 4))
      .slice(0,4);
    const signature = JSON.stringify(selected);
    if (signature === previous) return;
    previous = signature;
    grid.hidden = !selected.length;
    grid.replaceChildren(...selected.map(({id,name,status}, index) => {
      const working = status === 'working';
      const room = document.createElement('span');
      room.className = 'personal-room';
      room.dataset.status = status || '';
      room.style.backgroundImage = 'url("./assets/office/room-' + id + '-v3.webp")';
      const avatar = new Image();
      avatar.alt = '';
      avatar.src = './assets/office/' + id + (working ? '-sit' : '-stand') + '.webp?v=rooms-v3-1219';
      const [x,y] = working ? seats[id] : [29,78];
      avatar.style.left = x + '%';
      avatar.style.bottom = (100-y) + '%';
      avatar.style.animationDelay = -index * .73 + 's';
      const caption = document.createElement('span');
      caption.textContent = name.replace(/（旧・.*）$/, '') + (labels[status] ? '　' + labels[status] : '');
      room.append(avatar, caption);
      return room;
    }));
  };
})();
