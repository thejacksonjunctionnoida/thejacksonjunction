/**
 * menu.js
 * Loads items from Firestore and supports:
 *  - Live updates
 *  - Real-time search
 *  - Greyed-out "Not Available Today" dishes
 *  - Grouping by category
 */

let allItems = [];

function initMenu() {
  if (!window.db) {
    console.warn('Firestore not initialized.');
    document.getElementById('empty-note').classList.remove('hidden');
    return;
  }

  const menuContainer = document.getElementById('menu-container');
  const emptyNote = document.getElementById('empty-note');

  db.collection('menuItems')
    .orderBy('category')
    .onSnapshot(
      (snapshot) => {
        menuContainer.innerHTML = '';
        allItems = [];
        if (snapshot.empty) {
          emptyNote.classList.remove('hidden');
          return;
        }
        emptyNote.classList.add('hidden');

        snapshot.forEach((doc) => {
          const data = { id: doc.id, ...doc.data() };
          allItems.push(data);
        });

        renderMenu(allItems);
      },
      (err) => {
        console.error('Error loading menu:', err);
        emptyNote.textContent = 'Unable to load menu.';
        emptyNote.classList.remove('hidden');
      }
    );
}

function renderMenu(items) {
  const menuContainer = document.getElementById('menu-container');
  menuContainer.innerHTML = '';

  // group by category
  const grouped = {};
  items.forEach((item) => {
    const cat = item.category || 'Uncategorized';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  });

  Object.keys(grouped).forEach((cat) => {
    const catHeader = document.createElement('div');
    catHeader.className = 'card cat-header';
    catHeader.innerHTML = `<h3>${escapeHtml(cat)}</h3>`;
    menuContainer.appendChild(catHeader);

    // Featured first
    const sortedItems = grouped[cat].sort((a, b) => {
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return 0;
    });

    sortedItems.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'menu-card card';
      if (item.available === false || item.visible === false) {
        card.classList.add('not-available');
      }

      const img = document.createElement('img');
      img.src = item.imageURL || 'assets/placeholder.png';
      img.alt = item.name;

      const meta = document.createElement('div');
      meta.className = 'meta';

      const title = document.createElement('h4');
      title.textContent = item.name;

      const desc = document.createElement('p');
      desc.className = 'desc';
      desc.textContent = item.description || '';

      const priceRow = document.createElement('div');
      priceRow.className = 'price-row';
      ['full', 'half', 'portion'].forEach((size) => {
        const pVal = item.price && item.price[size];
        if (pVal) {
          const pill = document.createElement('div');
          pill.className = 'price-pill';
          pill.textContent = `${capFirst(size)}: ₹${pVal}`;
          priceRow.appendChild(pill);
        }
      });

      const serves = document.createElement('p');
      serves.className = 'small';
      const sFull = item.serves?.full ? `Full: ${item.serves.full}` : '';
      const sHalf = item.serves?.half ? `Half: ${item.serves.half}` : '';
      const sPortion = item.serves?.portion ? `Portion: ${item.serves.portion}` : '';
      serves.textContent = [sFull, sHalf, sPortion].filter(Boolean).join(' | ');

      const badges = document.createElement('div');
      badges.className = 'badges';
      if (item.featured) {
        badges.innerHTML += `<span class="badge featured">⭐ Featured</span>`;
      }
      if (item.available === false || item.visible === false) {
        badges.innerHTML += `<span class="badge not-available-badge">🚫 Not Available Today</span>`;
      }

      meta.appendChild(title);
      if (desc.textContent) meta.appendChild(desc);
      meta.appendChild(priceRow);
      if (serves.textContent) meta.appendChild(serves);
      if (badges.innerHTML) meta.appendChild(badges);

      card.appendChild(img);
      card.appendChild(meta);
      menuContainer.appendChild(card);
    });
  });
}

/** 🔍 Real-time search filter */
function filterMenu() {
  const search = document.getElementById('search-input').value.toLowerCase();
  const filtered = allItems.filter((item) => {
    return (
      (item.name && item.name.toLowerCase().includes(search)) ||
      (item.description && item.description.toLowerCase().includes(search))
    );
  });
  renderMenu(filtered);
}

/* helpers */
function capFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
function escapeHtml(s) {
  if (!s) return '';
  return s.replace(/[&<>"'`=\/]/g, (c) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
      '=': '&#x3D;',
      '`': '&#96;',
    }[c];
  });
}
