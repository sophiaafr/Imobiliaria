// app.js - lógica central (frontend + admin) usando localStorage
const STORAGE_KEY = 'imobiliaria_props_v1';
const CLICKS_KEY = 'imobiliaria_clicks_v1';

// --- Dados iniciais (30 propriedades) ---
function initialDataset() {
  // cria 30 objetos com variação de tipo/status/cidade
  const types = ['Casa','Apartamento','Terreno','Comercial'];
  const statuses = ['Venda','Aluguel'];
  const cities = ['São Paulo','Rio de Janeiro','Belo Horizonte','Fortaleza','Curitiba'];
  const neighborhoods = ['Centro','Jardins','Copacabana','Savassi','Aldeota','Bela Vista','Moema'];
  const imgs = [
    'https://picsum.photos/seed/1/800/600',
    'https://picsum.photos/seed/2/800/600',
    'https://picsum.photos/seed/3/800/600',
    'https://picsum.photos/seed/4/800/600',
    'https://picsum.photos/seed/5/800/600'
  ];
  const arr = [];
  for (let i=1;i<=30;i++){
    const t = types[Math.floor(Math.random()*types.length)];
    const s = statuses[Math.floor(Math.random()*statuses.length)];
    const c = cities[Math.floor(Math.random()*cities.length)];
    const n = neighborhoods[Math.floor(Math.random()*neighborhoods.length)];
    const priceBase = 80000 + Math.floor(Math.random()*1200000);
    const rooms = t === 'Apartamento' || t === 'Casa' ? (1+Math.floor(Math.random()*5)) : 0;
    const bathrooms = rooms ? Math.max(1, Math.floor(rooms/2)+1) : Math.floor(Math.random()*2);
    const prop = {
      id: 'prop_' + i,
      title: `${t} ${i} em ${c}`,
      description: `Descrição do imóvel ${i}. Excelente localização em ${n}.`,
      type: t,
      status: s,
      price: priceBase,
      city: c,
      neighborhood: n,
      rooms,
      bathrooms,
      parking: Math.floor(Math.random()*3),
      areaTotal: 40 + Math.floor(Math.random()*300),
      address: `${n}, ${100+i} - CEP 00000-000`,
      images: [ imgs[i % imgs.length] ],
      createdAt: Date.now() - Math.floor(Math.random()*1000*60*60*24*90),
      clicks: Math.floor(Math.random()*200)
    };
    arr.push(prop);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
  // Save clicks too (for charts)
  const clicks = {};
  arr.forEach(p => clicks[p.id] = p.clicks || 0);
  localStorage.setItem(CLICKS_KEY, JSON.stringify(clicks));
  return arr;
}

function loadProperties(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return initialDataset();
  try { return JSON.parse(raw); } catch(e){ return initialDataset(); }
}

function saveProperties(arr){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

function loadClicks(){ 
  const raw = localStorage.getItem(CLICKS_KEY);
  if (!raw) {
    const obj = {};
    loadProperties().forEach(p => obj[p.id] = p.clicks || 0);
    localStorage.setItem(CLICKS_KEY, JSON.stringify(obj));
    return obj;
  }
  return JSON.parse(raw);
}
function saveClicks(obj){ localStorage.setItem(CLICKS_KEY, JSON.stringify(obj)); }

// --- RENDER PÚBLICO (index.html) ---
function formatPrice(v){ return v ? 'R$ ' + v.toLocaleString('pt-BR') : '-' }

function renderPropertyCard(p){
  const wrapper = document.createElement('div');
  wrapper.className = 'property';
  wrapper.innerHTML = `
    <div class="prop-img"><img src="${p.images && p.images[0] ? p.images[0] : 'https://picsum.photos/seed/placeholder/800/600'}" alt="${p.title}"></div>
    <div class="prop-body">
      <p class="prop-title">${p.title}</p>
      <p class="prop-sub">${p.type} • ${p.city} - ${p.neighborhood}</p>
      <p class="prop-sub small">${p.rooms} quartos • ${p.bathrooms} banheiros • ${p.areaTotal} m²</p>
      <p style="margin:8px 0;font-weight:700">${formatPrice(p.price)} <span style="font-weight:400;color:var(--muted)"> - ${p.status}</span></p>
      <div style="display:flex;gap:8px">
        <a class="btn" href="details.html?id=${encodeURIComponent(p.id)}">Ver detalhes</a>
        <button class="btn muted" onclick="contactSimulate('${p.id}')">Contato</button>
      </div>
    </div>
  `;
  return wrapper;
}

function contactSimulate(id){
  // apenas uma simulação para contar cliques
  const clicks = loadClicks();
  clicks[id] = (clicks[id] || 0) + 1;
  saveClicks(clicks);
  alert('Contato solicitado. Um corretor entrará em contato (simulação).');
  // update charts only in admin if open
  if (window.updateAdminCharts) window.updateAdminCharts();
}

function runPublic(){
  const grid = document.getElementById('propertiesGrid');
  if (!grid) return;
  const props = loadProperties();
  const form = document.getElementById('searchForm');
  const resetBtn = document.getElementById('resetFilters');

  function doSearch(e){
    if (e) e.preventDefault();
    const type = document.getElementById('filterType').value;
    const city = document.getElementById('filterCity').value.trim().toLowerCase();
    const neighborhood = document.getElementById('filterNeighborhood').value.trim().toLowerCase();
    const minPrice = parseFloat(document.getElementById('minPrice').value || 0);
    const maxPrice = parseFloat(document.getElementById('maxPrice').value || 0);
    const minRooms = parseInt(document.getElementById('minRooms').value || 0);
    const status = document.getElementById('filterStatus').value;
    let results = props.filter(p => {
      if (type && p.type !== type) return false;
      if (status && p.status !== status) return false;
      if (city && (!p.city || !p.city.toLowerCase().includes(city))) return false;
      if (neighborhood && (!p.neighborhood || !p.neighborhood.toLowerCase().includes(neighborhood))) return false;
      if (minPrice && p.price < minPrice) return false;
      if (maxPrice && maxPrice>0 && p.price > maxPrice) return false;
      if (minRooms && p.rooms < minRooms) return false;
      return true;
    });
    grid.innerHTML = '';
    if (results.length === 0) {
      grid.innerHTML = '<p class="card">Nenhum imóvel encontrado com esses filtros.</p>';
      return;
    }
    results.forEach(p => grid.appendChild(renderPropertyCard(p)));
  }

  form.addEventListener('submit', doSearch);
  resetBtn.addEventListener('click', () => {
    form.reset();
    doSearch();
  });

  doSearch();
}

// --- DETALHES (details.html) ---
function renderPropertyDetails(id){
  const props = loadProperties();
  const p = props.find(x => x.id === id);
  const container = document.getElementById('detailContainer');
  if (!p) { container.innerHTML = '<div class="card"><p>Imóvel não encontrado.</p></div>'; return; }
  // increment click view as visualização
  const clicks = loadClicks();
  clicks[id] = (clicks[id] || 0) + 1;
  saveClicks(clicks);

  const imagesHtml = (p.images || []).map(src => `<div class="prop-img" style="height:260px"><img src="${src}" /></div>`).join('');
  container.innerHTML = `
    <div class="card">
      <div style="display:flex;gap:16px;flex-direction:column">
        <h2>${p.title} <small style="float:right">${formatPrice(p.price)} • ${p.status}</small></h2>
        <div class="prop-body">
          <div>${imagesHtml}</div>
          <p class="small"><b>Localização:</b> ${p.address} — ${p.city} / ${p.neighborhood}</p>
          <p><b>Características:</b> ${p.rooms} quartos • ${p.bathrooms} banheiros • ${p.parking} vagas • ${p.areaTotal} m²</p>
          <p>${p.description}</p>
          <p class="small">Visualizações/Contatos: ${loadClicks()[p.id] || 0}</p>
          <a class="btn" href="index.html">Voltar</a>
        </div>
      </div>
    </div>
  `;
}

// --- ADMIN ---
function runAdmin(){
  const loginSection = document.getElementById('loginSection');
  const adminPanel = document.getElementById('adminPanel');
  if (!loginSection) return; // não está em admin.html

  const loginForm = document.getElementById('loginForm');
  const adminList = document.getElementById('adminList');
  const propertyForm = document.getElementById('propertyForm');
  const cancelEdit = document.getElementById('cancelEdit');
  const logoutBtn = document.getElementById('logoutBtn');
  const resetData = document.getElementById('resetData');

  // simple auth
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('adminUser').value;
    const pass = document.getElementById('adminPass').value;
    if (user === 'admin' && pass === 'admin123') {
      loginSection.style.display = 'none';
      adminPanel.style.display = 'block';
      loadAdminData();
    } else {
      alert('Credenciais inválidas.');
    }
  });

  logoutBtn.addEventListener('click', ()=>{
    adminPanel.style.display = 'none';
    loginSection.style.display = 'block';
    document.getElementById('adminUser').value = '';
    document.getElementById('adminPass').value = '';
  });

  resetData.addEventListener('click', ()=>{
    if (!confirm('Resetar os dados para os 30 exemplos iniciais?')) return;
    initialDataset();
    loadAdminData();
    alert('Dados resetados.');
  });

  // property add/edit
  propertyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const props = loadProperties();
    const id = document.getElementById('propId').value || ('prop_' + (Date.now()));
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const type = document.getElementById('type').value;
    const status = document.getElementById('status').value;
    const price = parseFloat(document.getElementById('price').value) || 0;
    const city = document.getElementById('city').value;
    const neighborhood = document.getElementById('neighborhood').value;
    const rooms = parseInt(document.getElementById('rooms').value || 0);
    const bathrooms = parseInt(document.getElementById('bathrooms').value || 0);
    const parking = parseInt(document.getElementById('parking').value || 0);
    const areaTotal = parseFloat(document.getElementById('areaTotal').value || 0);
    const address = document.getElementById('address').value;

    // process images
    const files = document.getElementById('images').files;
    const images = [];
    for (let i=0;i<files.length && i<5;i++){
      const f = files[i];
      const dataUrl = await fileToDataURL(f);
      images.push(dataUrl);
    }

    const existingIdx = props.findIndex(p => p.id === id);
    const newObj = {
      id, title, description, type, status, price, city, neighborhood, rooms, bathrooms, parking, areaTotal, address,
      images: images.length ? images : (existingIdx !== -1 ? props[existingIdx].images : ['https://picsum.photos/seed/new/800/600']),
      createdAt: existingIdx !== -1 ? props[existingIdx].createdAt : Date.now(),
      clicks: existingIdx !== -1 ? props[existingIdx].clicks || 0 : 0
    };
    if (existingIdx !== -1) props[existingIdx] = newObj;
    else props.unshift(newObj);
    saveProperties(props);
    loadAdminData();
    propertyForm.reset();
    alert('Imóvel salvo.');
  });

  cancelEdit.addEventListener('click', () => {
    document.getElementById('propId').value = '';
    propertyForm.reset();
  });

  function fileToDataURL(file){
    return new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = () => rej('erro leitura arquivo');
      reader.readAsDataURL(file);
    });
  }

  // list, edit, delete
  function loadAdminData(){
    const props = loadProperties();
    const clicks = loadClicks();
    adminList.innerHTML = '';
    props.forEach(p => {
      const row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = `
        <div style="flex:1">
          <div style="font-weight:700">${p.title}</div>
          <div class="small">${p.type} • ${p.city} • ${formatPrice(p.price)} • ${p.status}</div>
          <div class="small">Criado: ${new Date(p.createdAt).toLocaleDateString()} — Cliques: ${clicks[p.id] || 0}</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" onclick='editProperty("${p.id}")'>Editar</button>
          <button class="btn muted" onclick='viewPropertyAdmin("${p.id}")'>Ver</button>
          <button class="btn danger" onclick='deleteProperty("${p.id}")'>Excluir</button>
        </div>
      `;
      adminList.appendChild(row);
    });
    // atualizar gráficos
    updateAdminCharts();
  }

  // expose functions globally for inline onclicks
  window.editProperty = function(id){
    const props = loadProperties();
    const p = props.find(x => x.id === id);
    if (!p) return alert('Imóvel não encontrado');
    document.getElementById('propId').value = p.id;
    document.getElementById('title').value = p.title;
    document.getElementById('description').value = p.description;
    document.getElementById('type').value = p.type;
    document.getElementById('status').value = p.status;
    document.getElementById('price').value = p.price;
    document.getElementById('city').value = p.city;
    document.getElementById('neighborhood').value = p.neighborhood;
    document.getElementById('rooms').value = p.rooms;
    document.getElementById('bathrooms').value = p.bathrooms;
    document.getElementById('parking').value = p.parking;
    document.getElementById('areaTotal').value = p.areaTotal;
    document.getElementById('address').value = p.address;
    window.scrollTo({top:0, behavior:'smooth'});
  };

  window.viewPropertyAdmin = function(id){
    const props = loadProperties();
    const p = props.find(x => x.id === id);
    if (!p) return alert('Imóvel não encontrado');
    const modalHtml = `
      <div style="position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center">
        <div style="width:90%;max-width:900px;background:white;padding:16px;border-radius:8px;max-height:90vh;overflow:auto">
          <h3>${p.title} <small style="float:right">${formatPrice(p.price)}</small></h3>
          <p class="small">${p.type} • ${p.city} - ${p.neighborhood}</p>
          <div>${(p.images || []).map(src=>`<img style="max-width:48%;margin:6px;border-radius:6px" src="${src}" />`).join('')}</div>
          <p>${p.description}</p>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button class="btn" onclick="document.getElementById('adminOverlay')?.remove()">Fechar</button>
          </div>
        </div>
      </div>
    `;
    const el = document.createElement('div');
    el.id = 'adminOverlay';
    el.innerHTML = modalHtml;
    document.body.appendChild(el);
  };

  window.deleteProperty = function(id){
    if (!confirm('Excluir imóvel? Esta ação não pode ser desfeita.')) return;
    let props = loadProperties();
    props = props.filter(p => p.id !== id);
    saveProperties(props);
    const clicks = loadClicks();
    delete clicks[id];
    saveClicks(clicks);
    loadAdminData();
  };

  // GRÁFICOS
  let charts = {};
  window.updateAdminCharts = function(){
    const props = loadProperties();
    const clicks = loadClicks();
    // status pie
    const countsStatus = props.reduce((acc,p)=>{ acc[p.status] = (acc[p.status]||0)+1; return acc; }, {});
    const typesCount = props.reduce((acc,p)=>{ acc[p.type] = (acc[p.type]||0)+1; return acc; }, {});
    const cityCount = props.reduce((acc,p)=>{ acc[p.city] = (acc[p.city]||0)+1; return acc; }, {});
    // price sum by type
    const priceSumByType = {};
    props.forEach(p => priceSumByType[p.type] = (priceSumByType[p.type] || 0) + (p.price || 0));
    // clicks top 6
    const clicksArr = Object.keys(clicks).map(k => ({id:k, clicks:clicks[k]}));
    clicksArr.sort((a,b)=>b.clicks-a.clicks);
    const topClicks = clicksArr.slice(0,6).map(c=> {
      const p = props.find(x=>x.id===c.id);
      return {title: p ? p.title : c.id, clicks: c.clicks};
    });

    // helper to render/update chart
    function draw(id, type, labels, data, options){
      if (charts[id]) charts[id].destroy();
      const ctx = document.getElementById(id).getContext('2d');
      charts[id] = new Chart(ctx, {
        type,
        data: {
          labels,
          datasets: [{ label: '', data }]
        },
        options: options || {}
      });
    }

    draw('chartStatus','pie', Object.keys(countsStatus), Object.values(countsStatus));
    draw('chartType','bar', Object.keys(typesCount), Object.values(typesCount), {indexAxis:'y'});
    draw('chartCity','bar', Object.keys(cityCount).slice(0,8), Object.values(cityCount).slice(0,8));
    draw('chartPriceSum','bar', Object.keys(priceSumByType), Object.values(priceSumByType));
    draw('chartClicks','bar', topClicks.map(t=>t.title), topClicks.map(t=>t.clicks));
  };

  // inicializar
  loadAdminData();
}
  /* -------------------------------------------
   MAPA (Leaflet + MarkerCluster) - Adicionado
   ------------------------------------------- */

 // URLs CDN (inserir em index.html ou já estão na página via <script> tag)
 // We'll dynamically ensure leaflet is available below.

function ensureLeafletAssetsLoaded(callback) {
    // se já existir L, chama callback
    if (window.L && window.L.markerClusterGroup) return callback();
    // adicionar CSS do leaflet e plugin
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    if (!document.getElementById('leaflet-markercluster-css')) {
      const link2 = document.createElement('link');
      link2.id = 'leaflet-markercluster-css';
      link2.rel = 'stylesheet';
      link2.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css';
      document.head.appendChild(link2);
      const link3 = document.createElement('link');
      link3.rel = 'stylesheet';
      link3.href = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css';
      document.head.appendChild(link3);
    }
    // adicionar scripts
    function addScript(id, src, onload) {
      if (document.getElementById(id)) return onload();
      const s = document.createElement('script');
      s.id = id;
      s.src = src;
      s.onload = onload;
      document.body.appendChild(s);
    }
    addScript('leaflet-js','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', () => {
      addScript('leaflet-markercluster-js','https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js', () => {
        callback();
      });
    });
  }
  
  let mapInstance = null;
  let markersGroup = null;
  let activeCircle = null;
  let lastMapCenter = null;
  
  function openMapModal() {
    document.getElementById('mapModal').style.display = 'flex';
    // init map only once
    ensureLeafletAssetsLoaded(() => {
      if (!mapInstance) initMap();
      setTimeout(() => mapInstance.invalidateSize(), 300);
    });
  }
  
  function closeMapModal() {
    document.getElementById('mapModal').style.display = 'none';
  }
  
  function initMap() {
    // cria mapa centrado em coordenadas médias (brasil)
    mapInstance = L.map('mapContainer').setView([-15.8, -47.9], 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(mapInstance);
  
    markersGroup = L.markerClusterGroup();
    mapInstance.addLayer(markersGroup);
  
    // adicionar marcadores
    addMarkersToMap();
  
    // clique no mapa para criar um círculo e filtrar
    mapInstance.on('click', function(e) {
      const latlng = e.latlng;
      const radius = parseFloat(document.getElementById('mapRadius').value) || 1000;
      applyCircleFilter(latlng, radius);
    });
  }
  
  function addMarkersToMap(filteredIds) {
    // limpa grupo
    markersGroup.clearLayers();
    const props = loadProperties(); // usa função já definida no app.js
    const list = filteredIds ? props.filter(p => filteredIds.includes(p.id)) : props;
    list.forEach(p => {
      // se propriedade não tem coords, tentamos inferir coords a partir do seed (para demo usamos random)
      // ideal: usar geocoding real; aqui criaremos coordenadas pseudo-aleatórias por cidade para demo
      const latlng = coordsForProperty(p);
      const marker = L.marker(latlng);
      marker.bindPopup(`<b>${p.title}</b><br>${p.city} • ${p.neighborhood}<br>${formatPrice(p.price)}<br><a href="details.html?id=${encodeURIComponent(p.id)}">Ver detalhes</a>`);
      marker.on('click', () => {
        // opcional: incrementar clique/visualização quando clicar no marcador
        const clicks = loadClicks();
        clicks[p.id] = (clicks[p.id]||0) + 1;
        saveClicks(clicks);
        if (window.updateAdminCharts) window.updateAdminCharts();
      });
      markersGroup.addLayer(marker);
    });
  }
  
  // Gera coordenadas pseudo-aleatórias por cidade (apenas para demo sem geocoding)
  function coordsForProperty(p) {
    // base por cidade
    const base = {
      'São Paulo': [-23.55, -46.63],
      'Rio de Janeiro': [-22.91, -43.18],
      'Belo Horizonte': [-19.92, -43.94],
      'Fortaleza': [-3.73, -38.52],
      'Curitiba': [-25.42, -49.27]
    };
    const b = base[p.city] || [-15.78, -47.93]; // centro do brasil
    // usar hash simples com id para variação estável
    let hash = 0;
    for (let i=0;i<p.id.length;i++) hash = (hash<<5) - hash + p.id.charCodeAt(i);
    const lat = b[0] + ((hash % 1000) / 10000);
    const lng = b[1] + ((hash % 2000) / 10000);
    return [lat, lng];
  }
  
  function applyCircleFilter(latlng, radius) {
    // desenha círculo (remove anterior)
    if (activeCircle) mapInstance.removeLayer(activeCircle);
    activeCircle = L.circle(latlng, {radius: radius, color: '#0b6efd', fillOpacity: 0.08}).addTo(mapInstance);
    mapInstance.fitBounds(activeCircle.getBounds(), {maxZoom: 14});
    // calcula propriedades dentro do raio
    const props = loadProperties();
    const ids = props.filter(p => {
      const c = coordsForProperty(p);
      const dist = mapInstance.distance(latlng, L.latLng(c[0], c[1]));
      return dist <= radius;
    }).map(p => p.id);
    // atualizar marcadores (apenas os filtrados)
    addMarkersToMap(ids);
    // atualizar listagem pública (se estiver em index.html)
    const grid = document.getElementById('propertiesGrid');
    if (grid) {
      grid.innerHTML = '';
      const propsAll = loadProperties();
      const filtered = propsAll.filter(p => ids.includes(p.id));
      if (filtered.length === 0) {
        grid.innerHTML = '<p class="card">Nenhum imóvel encontrado no raio selecionado.</p>';
      } else {
        filtered.forEach(p => grid.appendChild(renderPropertyCard(p)));
      }
    }
  }
  
  function clearMapFilter() {
    if (activeCircle) {
      mapInstance.removeLayer(activeCircle);
      activeCircle = null;
    }
    addMarkersToMap(); // re-adiciona todos
    // re-render public listing
    const grid = document.getElementById('propertiesGrid');
    if (grid) {
      grid.innerHTML = '';
      loadProperties().forEach(p => grid.appendChild(renderPropertyCard(p)));
    }
  }
  
  /* hook up buttons - garantimos que elementos existam antes de usar */
  document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('openMapBtn');
    const closeBtn = document.getElementById('closeMapBtn');
    const clearBtn = document.getElementById('clearMapFilter');
    if (openBtn) openBtn.addEventListener('click', openMapModal);
    if (closeBtn) closeBtn.addEventListener('click', closeMapModal);
    if (clearBtn) clearBtn.addEventListener('click', clearMapFilter);
  });
  
// --- bootstrap ---
document.addEventListener('DOMContentLoaded', () => {
  // decide qual função executar dependendo da página
  if (document.getElementById('propertiesGrid')) runPublic();
  if (document.getElementById('loginSection')) runAdmin();
});
