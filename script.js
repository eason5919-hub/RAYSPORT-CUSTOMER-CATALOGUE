const products = catalogueProducts;
let currentCategory = "ALL";
let currentPcdFilter = "";
const imageCacheVersion = Date.now();
const categoryCardCache = {};
const productsBySku = new Map(products.map(product => [product.sku, product]));

const RAYSPORT_TYRE_BANNER_SRC = "raysport-tyre-banner.png";

const sheetCategories = [
  "ALL",
  "RAYSPORT TYRE",
  "14",
  "15X6.5",
  "15X7.0",
  "16X",
  "17X",
  "18X",
  "19X",
  "20X",
  "4X4",
  "NEW ARRIVAL",
  "FORGED"
];

const allIncludeCategories = [
  "RAYSPORT TYRE",
  "14",
  "15X6.5",
  "15X7.0",
  "16X",
  "17X",
  "18X",
  "19X",
  "20X",
  "FORGED"
];

const pcdCategories = [
  "4X100",
  "4X108",
  "4X114.3",
  "5X100",
  "5X108",
  "5X112",
  "5X113.1",
  "5X114.3",
  "5X120",
  "6X114.3",
  "6X139.7",
  "8X100/110",
  "8X100/114.3",
  "10X100/114.3",
  "12X135/139.7"
];

function scrollPageToTop(){
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth"
  });
}

function normalizeText(text){
  return String(text || "")
    .toUpperCase()
    .replace(/\s+/g, "")
    .trim();
}

function productMatchesPcd(product, pcd){
  if(!pcd) return true;
  if(isTyreProduct(product)) return false;

  const normalizedPcd = normalizeText(pcd);
  const normalizedDesc = normalizeText(product.description || "");

  return normalizedDesc.includes(normalizedPcd);
}

function productMatchesMainCategory(product, category){
  if(category === "ALL"){
    return allIncludeCategories.includes(product.category);
  }

  return product.category === category;
}

function getDriveImageSource(product, type){
  if(type === "front"){
    return product.frontOriginal || product.frontImage || "";
  }

  return product.sideOriginal || product.sideImage || "";
}

function getDriveFileId(url){
  if(!url) return "";

  if(url.includes("/d/")){
    return url.split("/d/")[1].split("/")[0];
  }

  if(url.includes("id=")){
    return url.split("id=")[1].split("&")[0];
  }

  return "";
}

function addImageCacheParam(url){
  if(!url) return "";

  const separator = url.includes("?") ? "&" : "?";
  return url + separator + "cache=" + imageCacheVersion;
}

function getDriveImageUrls(product, type, size = 1000){
  const url = getDriveImageSource(product, type);
  if(!url) return [];

  const fileId = getDriveFileId(url);
  const urls = [];

  if(fileId){
    urls.push(
      "https://drive.google.com/thumbnail?id=" +
      fileId +
      "&sz=w" + size + "&cache=" +
      imageCacheVersion
    );
    urls.push("https://lh3.googleusercontent.com/d/" + fileId + "=w" + size);
    urls.push(
      "https://drive.google.com/uc?export=view&id=" +
      fileId +
      "&cache=" +
      imageCacheVersion
    );
  }

  urls.push(addImageCacheParam(url));

  return urls.filter((item, index) => item && urls.indexOf(item) === index);
}

function getDriveViewerImageUrls(product, type, size = 1600){
  const url = getDriveImageSource(product, type);
  if(!url) return [];

  const fileId = getDriveFileId(url);
  const urls = [];

  if(fileId){
    urls.push("https://lh3.googleusercontent.com/d/" + fileId + "=w" + size);
    urls.push(
      "https://drive.google.com/uc?export=view&id=" +
      fileId +
      "&cache=" +
      imageCacheVersion
    );
    urls.push(
      "https://drive.google.com/thumbnail?id=" +
      fileId +
      "&sz=w" + size + "&cache=" +
      imageCacheVersion
    );
  }

  urls.push(addImageCacheParam(url));

  return urls.filter((item, index) => item && urls.indexOf(item) === index);
}

function getDriveImageTag(product, type, extraAttributes = ""){
  const urls = getDriveImageUrls(product, type, 500);
  if(urls.length === 0) return "";

  const fallbackUrls = urls.slice(1).map(escapeHtml).join("|");
  const attrs = extraAttributes ? " " + extraAttributes : "";

  return `<img src="${escapeHtml(urls[0])}" alt=""${attrs} onerror="handleProductImageError(this)" data-fallback-srcs="${fallbackUrls}">`;
}

function handleProductImageError(img){
  const fallbackUrls = (img.dataset.fallbackSrcs || "").split("|").filter(Boolean);
  const nextUrl = fallbackUrls.shift();

  if(nextUrl){
    img.dataset.fallbackSrcs = fallbackUrls.join("|");
    img.src = nextUrl;
    return;
  }

  img.onerror = null;
  img.classList.add("imageFailed");
}

function isTyreProduct(product){
  return normalizeText(product && product.category) === normalizeText("RAYSPORT TYRE");
}

function escapeHtml(value){
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showCategory(category){
  if(sheetCategories.includes(category)){
    currentCategory = category;
  }else if(pcdCategories.includes(category)){
    if(currentPcdFilter === category){
      currentPcdFilter = "";
    }else{
      currentPcdFilter = category;
    }
  }

  updateActiveButtons();
  showCachedCategory();
  scrollPageToTop();
}

function updateActiveButtons(){
  document.querySelectorAll(".categoryMenu button").forEach(btn => {
    btn.classList.remove("active");

    if(btn.textContent.trim() === currentCategory || btn.getAttribute("onclick") === `showCategory('${currentCategory}')`){
      btn.classList.add("active");
    }
  });

  document.querySelectorAll(".pcdMenu button").forEach(btn => {
    btn.classList.remove("active");

    if(btn.textContent.trim() === currentPcdFilter){
      btn.classList.add("active");
    }
  });
}

function showCachedCategory(){
  const grid = document.getElementById("productGrid");

  while(grid.firstChild){
    grid.removeChild(grid.firstChild);
  }

  if(currentCategory === "RAYSPORT TYRE"){
    grid.appendChild(createTyreCategoryBanner());
  }

  if(!categoryCardCache[currentCategory]){
    const categoryProducts = products.filter(p =>
      productMatchesMainCategory(p, currentCategory)
    );

    categoryCardCache[currentCategory] = categoryProducts.map(createProductCard);
  }

  const q = document.getElementById("search").value.trim().toLowerCase();

  let matchCount = 0;
  categoryCardCache[currentCategory].forEach(card => {
    const p = productsBySku.get(card.dataset.sku);

    const searchable = (
      (p.description || "") + " " +
      (p.status || "") + " " +
      (p.extraInfo || "") + " " +
      (p.remark || "")
    ).toLowerCase();

    const matchSearch = searchable.includes(q);
    const matchPcd = productMatchesPcd(p, currentPcdFilter);

    if(matchSearch && matchPcd){
      grid.appendChild(card);
      matchCount++;
    }
  });

  if(matchCount === 0){
    const message = document.createElement("p");
    message.className = "emptyCatalogue";
    message.textContent = "No products match your filters.";
    grid.appendChild(message);
  }
}

function createTyreCategoryBanner(){
  const banner = document.createElement("div");
  banner.className = "tyreCategoryBanner";

  const img = document.createElement("img");
  img.alt = "RAYSPORT TYRE";
  img.src = RAYSPORT_TYRE_BANNER_SRC;

  banner.appendChild(img);

  return banner;
}

function createProductCard(p){
  const card = document.createElement("div");
  card.className = "card";
  card.dataset.sku = p.sku;

  if(p.rowColor){
    card.style.backgroundColor = p.rowColor;
  }

  card.innerHTML = `
    <button class="photo" type="button" aria-label="View photos of ${escapeHtml(p.description || p.sku)}">
      ${getDriveImageTag(p, "front", 'loading="lazy" decoding="async"') || "No photo yet"}
    </button>

    <div class="info">
      <div class="desc">${escapeHtml(p.description || "")}</div>

      <div class="stockBox">
        <span class="stock">${escapeHtml(p.status || "")}</span>
        ${p.extraInfo
          ? `<span class="extraInfo" style="color:${escapeHtml(p.extraInfoColor || "red")}">${escapeHtml(p.extraInfo)}</span>`
          : ""}
      </div>
      ${p.remark ? `<div class="remark">${escapeHtml(p.remark)}</div>` : ""}
    </div>
  `;
  card.querySelector(".photo").onclick = () => openPhotoViewer(p.sku);

  return card;
}

document.getElementById("search").addEventListener("input", () => {
  showCachedCategory();
});

document.getElementById("clearSearchButton").onclick = () => {
  document.getElementById("search").value = "";
  showCachedCategory();
};

document.getElementById("refreshAppButton").onclick = () => {
  window.location.reload();
};

let currentPhotoIndex = 0;
let currentPhotos = [];

function openPhotoViewer(sku){
  const p = productsBySku.get(sku);

  if(!p) return;

  document.getElementById("viewerProductDetails").textContent = p.description || p.sku;
  currentPhotos = [];

  if(p.frontOriginal || p.frontImage){
    currentPhotos.push({
      title: "Front View",
      product: p,
      type: "front"
    });
  }

  if(p.sideOriginal || p.sideImage){
    currentPhotos.push({
      title: "Side View",
      product: p,
      type: "side"
    });
  }

  if(currentPhotos.length === 0){
    alert("No photo available");
    return;
  }

  currentPhotoIndex = 0;
  showCurrentPhoto();

  document.getElementById("photoViewer").classList.remove("hidden");
}

function showCurrentPhoto(){
  const photo = currentPhotos[currentPhotoIndex];

  const viewerImage = document.getElementById("viewerImage");
  const urls = getDriveViewerImageUrls(photo.product, photo.type);

  viewerImage.dataset.fallbackSrcs = urls.slice(1).join("|");
  viewerImage.onerror = function(){
    handleProductImageError(this);
  };
  viewerImage.classList.remove("imageFailed");
  viewerImage.alt = photo.title + " of " + photo.product.description;
  viewerImage.src = urls[0] || "";

  document.getElementById("viewerTitle").textContent = photo.title;
}

function nextPhoto(){
  currentPhotoIndex++;

  if(currentPhotoIndex >= currentPhotos.length){
    currentPhotoIndex = 0;
  }

  showCurrentPhoto();
}

function prevPhoto(){
  currentPhotoIndex--;

  if(currentPhotoIndex < 0){
    currentPhotoIndex = currentPhotos.length - 1;
  }

  showCurrentPhoto();
}

function closePhotoViewer(){
  document.getElementById("photoViewer").classList.add("hidden");
}

document.getElementById("search").value = "";
showCategory("ALL");

document.addEventListener("dblclick", function(event){
  event.preventDefault();
}, { passive:false });
