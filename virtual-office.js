(() => {
  'use strict';
  const grid = document.querySelector('#virtual-office');
  // Chair centers and floor level as percentages of each illustration.
  const seats = {
    amal:[43,65], aya:[36,63], diego:[39,66], fumi:[34,66], hazuki:[39,66],
    mei:[41,63], minju:[40,64], minori:[41,65], nagi:[41,64], noah:[39,63],
    rena:[40,66], ritsu:[42,66], takumi:[43,62], urara:[39,63], yui:[42,62]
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
      room.style.backgroundImage = 'url("./assets/office/room-' + id + '.webp")';
      const avatar = new Image();
      avatar.alt = '';
      avatar.src = './assets/office/' + id + (working ? '-sit' : '-stand') + '.webp?v=rooms-1218b';
      const [x,y] = working ? seats[id] : [56,80];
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
