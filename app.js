const CMS_API_URL = 'http://localhost:5000/api/perfumes';

const FB_PAGE_USERNAME = '@wielfragrances';

const FB_PAGE_ID = '1516222311579352';

function formatPeso(rawPrice) {
    // Strips any existing ₱ or commas, converts to a clean number, and adds ₱ + commas
    const numeric = parseFloat(String(rawPrice).replace(/[^\d.]/g, ''));
    if (isNaN(numeric)) return `₱${rawPrice}`;
    return '₱' + numeric.toLocaleString('en-PH');
}


let allPerfumes = [];
let selectionBag = [];
let activePillFilter = 'all';

async function loadPerfumes() {
    const container = document.getElementById('catalog-grid');
    try {
        const response = await fetch(CMS_API_URL);
        allPerfumes = await response.json();
        renderCatalog(allPerfumes);
    } catch (error) {
        container.innerHTML = '<p class="status-msg">Unable to connect to WIEL CMS. Please ensure app.py is running.</p>';
    }
}

function renderCatalog(list) {
    const container = document.getElementById('catalog-grid');
    if (list.length === 0) {
        container.innerHTML = '<p class="status-msg">No fragrances match your current filter.</p>';
        return;
    }

    container.innerHTML = list.map(perfume => `
        <article class="card">
            <div class="card-img-wrap" onclick="openModal(${perfume.id})">
                ${perfume.image_url ? `<img src="${perfume.image_url}" alt="${perfume.name}">` : ''}
                <span class="quick-view-tag">Inspect Pyramid</span>
            </div>
            <div class="card-body">
                <div class="card-top">
                    <h2 class="card-title" onclick="openModal(${perfume.id})">${perfume.name}</h2>
                    <span class="card-price">${formatPeso(perfume.price)}</span>
                </div>
                <div class="card-size">${perfume.bottle_size}</div>
                
                <div class="mini-pyramid">
                    <div><strong>Top</strong> ${perfume.pyramid.top}</div>
                    <div><strong>Heart</strong> ${perfume.pyramid.heart}</div>
                    <div><strong>Base</strong> ${perfume.pyramid.base}</div>
                </div>

                <div class="card-actions">
                    <button class="btn-outline" onclick="openModal(${perfume.id})">Scent Notes</button>
                    <button class="btn-solid" onclick="addToBag(${perfume.id})">Select</button>
                </div>
            </div>
        </article>
    `).join('');
}

function setQuickFilter(keyword, btnElement) {
    activePillFilter = keyword;
    document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    btnElement.classList.add('active');
    filterCatalog();
}

function filterCatalog() {
    const searchText = document.getElementById('search-input').value.toLowerCase();
    const filtered = allPerfumes.filter(p => {
        const combinedText = `${p.name} ${p.pyramid.top} ${p.pyramid.heart} ${p.pyramid.base} ${p.description}`.toLowerCase();
        const matchesSearch = combinedText.includes(searchText);
        const matchesPill = activePillFilter === 'all' || combinedText.includes(activePillFilter);
        return matchesSearch && matchesPill;
    });
    renderCatalog(filtered);
}

// --- Modal Logic ---
function openModal(id) {
    const perfume = allPerfumes.find(p => p.id === id);
    if (!perfume) return;

    document.getElementById('modal-img').innerHTML = perfume.image_url 
        ? `<img src="${perfume.image_url}" alt="${perfume.name}">` 
        : '';
    document.getElementById('modal-size').textContent = perfume.bottle_size;
    document.getElementById('modal-title').textContent = perfume.name;
    document.getElementById('modal-price').textContent = formatPeso(perfume.price);
    document.getElementById('modal-desc').textContent = perfume.description;
    document.getElementById('modal-top').textContent = perfume.pyramid.top;
    document.getElementById('modal-heart').textContent = perfume.pyramid.heart;
    document.getElementById('modal-base').textContent = perfume.pyramid.base;

    document.getElementById('modal-add-btn').onclick = () => {
        addToBag(perfume.id);
        closeModal();
        toggleDrawer(true);
    };

    document.getElementById('detail-modal').classList.add('open');
}

function closeModal() {
    document.getElementById('detail-modal').classList.remove('open');
}

function closeModalOnBackdrop(e) {
    if (e.target.id === 'detail-modal') closeModal();
}

// --- Selection Bag Logic ---
function addToBag(id) {
    const perfume = allPerfumes.find(p => p.id === id);
    if (!perfume) return;
    selectionBag.push(perfume);
    updateBagUI();
}

function removeFromBag(index) {
    selectionBag.splice(index, 1);
    updateBagUI();
}

function updateBagUI() {
    document.getElementById('bag-count').textContent = selectionBag.length;
    const container = document.getElementById('drawer-items');

    if (selectionBag.length === 0) {
        container.innerHTML = '<p class="empty-msg">Your selection is currently empty.</p>';
        return;
    }

    container.innerHTML = selectionBag.map((item, idx) => `
        <div class="bag-item">
            <div>
                <div class="bag-item-name">${item.name}</div>
                <div class="bag-item-meta">${item.bottle_size} &bull; ${formatPeso(item.price)}</div>
            </div>
            <button class="remove-item" onclick="removeFromBag(${idx})">Remove</button>
        </div>
    `).join('');
}

function toggleDrawer(open) {
    const drawer = document.getElementById('bag-drawer');
    document.getElementById('copy-feedback').textContent = '';
    if (open) drawer.classList.add('open');
    else drawer.classList.remove('open');
}

function closeDrawerOnBackdrop(e) {
    if (e.target.id === 'bag-drawer') toggleDrawer(false);
}

function formatOrderMessage() {
    const lines = selectionBag.map(item => `- ${item.name} (${item.bottle_size}) - ${formatPeso(item.price)}`);
    return `Hello WIEL! I would like to inquire about:\n${lines.join('\n')}`;
}

function copyOrderList() {
    if (selectionBag.length === 0) return;
    navigator.clipboard.writeText(formatOrderMessage()).then(() => {
        document.getElementById('copy-feedback').textContent = 'Order list copied to clipboard!';
    });
}


function orderViaMessenger() {
    if (selectionBag.length === 0) {
        document.getElementById('copy-feedback').textContent = 'Please select at least one fragrance first.';
        return;
    }

    const message = formatOrderMessage();
    const encodedText = encodeURIComponent(message);
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    const messengerUrl = isMobile
        ? 'https://m.me/' + FB_PAGE_ID + '?text=' + encodedText
        : 'https://facebook.com/' + FB_PAGE_ID;

    navigator.clipboard.writeText(message).catch(() => {});
    document.getElementById('copy-feedback').textContent = 'Order copied! Press Ctrl+V (or Paste) in chat to send.';
    
    window.open(messengerUrl, '_blank', 'noopener,noreferrer');
}




loadPerfumes();
