const API = (window.APP_CONFIG && window.APP_CONFIG.apiBase) || window.location.origin;
const authScreen = document.getElementById("auth-screen");
const appScreen = document.getElementById("app-screen");

let TOKEN = sessionStorage.getItem("token") || "";
let USER = JSON.parse(sessionStorage.getItem("user")) || null;

// =========================================================
// DOM
// =========================================================
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const currentUsername = document.getElementById("currentUsername");
const currentUserRole = document.getElementById("currentUserRole");
const logoutBtn = document.getElementById("logoutBtn");
const izinOnayBtn = document.getElementById("izinOnayBtn");
const dashboardBtn = document.getElementById("dashboardBtn");
const personelBtn = document.getElementById("personelBtn");
const departmanBtn = document.getElementById("departmanBtn");
const pozisyonBtn = document.getElementById("pozisyonBtn");
const izinBtn = document.getElementById("izinBtn");
const puantajBtn = document.getElementById("puantajBtn");
const bordroBtn = document.getElementById("bordroBtn");

const personelForm = document.getElementById("personelForm");
const personelMessage = document.getElementById("personelMessage");
const personelList = document.getElementById("personelList");

const departmanForm = document.getElementById("departmanForm");
const departmanMessage = document.getElementById("departmanMessage");
const departmanList = document.getElementById("departmanList");

const pozisyonForm = document.getElementById("pozisyonForm");
const pozisyonMessage = document.getElementById("pozisyonMessage");
const pozisyonList = document.getElementById("pozisyonList");

const departmanSelect = document.getElementById("departman_id");
const pozisyonSelect = document.getElementById("pozisyon_id");

const izinForm = document.getElementById("izinForm");
const puantajForm = document.getElementById("puantajForm");
const bordroForm = document.getElementById("bordroForm");
const bordroList = document.getElementById("bordroList");

const personelHistoryForm = document.getElementById("personelHistoryForm");
const personelHistoryList = document.getElementById("personelHistoryList");
const izinBakiyeForm = document.getElementById("izinBakiyeForm");
const izinBakiyeResult = document.getElementById("izinBakiyeResult");
const bordroLockForm = document.getElementById("bordroLockForm");
const bordroCorrectForm = document.getElementById("bordroCorrectForm");
const bordroLockSelect = document.getElementById("lock_bordro_id");
const bordroCorrectSelect = document.getElementById("correct_bordro_id");
const aylikRaporForm = document.getElementById("aylikRaporForm");
const sgkRaporForm = document.getElementById("sgkRaporForm");
const izinOnayList = document.getElementById("izinOnayList");

// dashboard
const statPersonel = document.getElementById("statPersonel");
const statBordro = document.getElementById("statBordro");
const statIzin = document.getElementById("statIzin");

// =========================================================
// YARDIMCILAR
// =========================================================
function showSection(id) {

    document.querySelectorAll(".section")
    .forEach(section=>{
        section.classList.add("hidden");
    });

    const target=document.getElementById(id);

    if(target){
        target.classList.remove("hidden");

        window.history.pushState(
            {},
            "",
            `#${id}`
        );
    }

}

function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${TOKEN}`
  };
}

function isManagementRole() {
  return USER && ["Yönetici", "İK Personeli"].includes(USER.rol);
}

function isAdminRole() {
  return USER && USER.rol === "Yönetici";
}

function isSelfServicePersonel() {
  return USER && USER.rol === "Personel" && Number(USER.personel_id || 0) > 0;
}

function canViewOperationalData() {
  return USER && ["Yönetici", "İK Personeli", "Bordro Uzmanı"].includes(USER.rol);
}

function canManageReferenceData() {
  return isManagementRole();
}

function getDefaultSection() {
  return canViewOperationalData() ? "dashboard" : "izin";
}

function setButtonVisible(button, visible) {
  if (!button) return;
  button.style.display = visible ? "inline-flex" : "none";
}

function setSectionVisible(sectionId, visible) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  section.classList.toggle("hidden", !visible);
}

function openSectionIfAllowed(sectionId) {
  const section = document.getElementById(sectionId);
  if (!section || section.classList.contains("hidden")) return;
  showSection(sectionId);
}

function setSession(user, token) {
  USER = user;
  TOKEN = token;

  sessionStorage.setItem("token", token);
  sessionStorage.setItem("user", JSON.stringify(user));

  renderSession();
}

function clearSession() {
  USER = null;
  TOKEN = "";

  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");

  renderSession();
}

function renderSession() {
  if (USER && TOKEN) {
    authScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");

    currentUsername.textContent = USER.kullanici_adi;
    currentUserRole.textContent = USER.rol;

    setButtonVisible(dashboardBtn, canViewOperationalData());
    setButtonVisible(personelBtn, canManageReferenceData());
    setButtonVisible(departmanBtn, canManageReferenceData());
    setButtonVisible(pozisyonBtn, canManageReferenceData());
    setButtonVisible(izinBtn, true);
    setButtonVisible(izinOnayBtn, isIzinOnayciRol());
    setButtonVisible(puantajBtn, canViewOperationalData());
    setButtonVisible(bordroBtn, canViewOperationalData());

    if (personelForm) personelForm.style.display = canManageReferenceData() ? "grid" : "none";
    if (personelHistoryForm) personelHistoryForm.style.display = (canManageReferenceData() || isSelfServicePersonel()) ? "grid" : "none";
    if (izinBakiyeForm) izinBakiyeForm.style.display = (canManageReferenceData() || isSelfServicePersonel()) ? "grid" : "none";
    if (bordroLockForm) bordroLockForm.style.display = isAdminRole() ? "grid" : "none";
    if (bordroCorrectForm) bordroCorrectForm.style.display = isAdminRole() ? "grid" : "none";

    if (currentUsername && USER.personel_ad && USER.personel_soyad) {
      currentUsername.textContent = `${USER.personel_ad} ${USER.personel_soyad}`;
    }

    openSectionIfAllowed(getDefaultSection());
  } else {
    authScreen.classList.remove("hidden");
    appScreen.classList.add("hidden");

    setButtonVisible(dashboardBtn, false);
    setButtonVisible(personelBtn, false);
    setButtonVisible(departmanBtn, false);
    setButtonVisible(pozisyonBtn, false);
    setButtonVisible(izinBtn, false);
    setButtonVisible(izinOnayBtn, false);
    setButtonVisible(puantajBtn, false);
    setButtonVisible(bordroBtn, false);

    if (personelForm) personelForm.style.display = "";
    if (personelHistoryForm) personelHistoryForm.style.display = "";
    if (izinBakiyeForm) izinBakiyeForm.style.display = "";
    if (bordroLockForm) bordroLockForm.style.display = "";
    if (bordroCorrectForm) bordroCorrectForm.style.display = "";
  }
}

function handleUnauthorized(status) {
  if (status === 401 || status === 403) {
    clearSession();
    loginMessage.textContent = "Oturum geçersiz. Tekrar giriş yapın.";
  }
}

function fillSelectWithPersoneller(selectId, personeller) {
  const select = document.getElementById(selectId);
  if (!select) return;

  const current = select.value;
  select.innerHTML = `<option value="">Personel seç</option>`;

  personeller.forEach((p) => {
    const option = document.createElement("option");
    option.value = p.id;
    option.textContent = `${p.ad} ${p.soyad}`;
    select.appendChild(option);
  });

  if (current) {
    select.value = current;
  }
}

function fillPersonelSelects(personeller) {
  [
    "izin_personel_id",
    "p_personel_id",
    "b_personel_id",
    "bakiye_personel_id",
    "gecmis_personel_id"
  ].forEach((id) => fillSelectWithPersoneller(id, personeller));
}

function fillSelfServicePersonelSelects() {
  if (!USER || !USER.personel_id) return;

  ["izin_personel_id", "bakiye_personel_id", "gecmis_personel_id"].forEach((id) => {
    const select = document.getElementById(id);
    if (!select) return;

    const label = USER.personel_ad && USER.personel_soyad
      ? `${USER.personel_ad} ${USER.personel_soyad}`
      : USER.kullanici_adi;

    select.innerHTML = `<option value="${USER.personel_id}">${label}</option>`;
    select.value = String(USER.personel_id);
    select.disabled = true;
  });
}

function formatBordroLabel(bordro) {
  const ay = String(bordro.ay).padStart(2, "0");
  const personelAdi = bordro.personel_adi || "Personel";
  return `#${bordro.id} - ${personelAdi} - ${bordro.yil}/${ay} - v${bordro.versiyon_no}`;
}

function fillBordroSelects(bordrolar) {
  [bordroLockSelect, bordroCorrectSelect].forEach((select) => {
    if (!select) return;

    const current = select.value;
    select.innerHTML = '<option value="">Bordro seç</option>';

    bordrolar.forEach((bordro) => {
      const option = document.createElement("option");
      option.value = bordro.id;
      option.textContent = formatBordroLabel(bordro);
      select.appendChild(option);
    });

    if (current) {
      select.value = current;
    }
  });
}

function isIzinOnayciRol() {
  return USER && ["Yönetici", "İK Personeli"].includes(USER.rol);
}

async function openProtectedPdf(path, fileName) {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: {
        Authorization: `Bearer ${TOKEN}`
      }
    });

    if (!res.ok) {
      handleUnauthorized(res.status);
      const data = await res.json().catch(() => ({}));
      alert(data.error || "PDF alınamadı.");
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.target = "_blank";
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("PDF indirme hatası:", error);
    alert("PDF indirilirken hata oluştu.");
  }
}

async function fetchJson(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: options.headers || getAuthHeaders(),
    ...options
  });

  const data = await response.json().catch(() => ({}));
  return { response, data };
}

function renderReferenceList(listElement, items, { labelKey, onEdit, onDelete }) {
  if (!listElement) return;

  listElement.innerHTML = "";

  if (!Array.isArray(items) || items.length === 0) {
    listElement.innerHTML = "<li>Kayıt bulunamadı.</li>";
    return;
  }

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "management-item";
    li.innerHTML = `
      <div>
        <strong>${item[labelKey]}</strong>
        <small>ID: ${item.id}</small>
      </div>
      <div class="action-row">
        <button type="button" class="secondary-btn" data-edit-id="${item.id}">Düzenle</button>
        <button type="button" class="danger-btn" data-delete-id="${item.id}">Sil</button>
      </div>
    `;

    const editBtn = li.querySelector("[data-edit-id]");
    const deleteBtn = li.querySelector("[data-delete-id]");

    if (editBtn) {
      editBtn.addEventListener("click", () => onEdit(item));
    }

    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => onDelete(item));
    }

    listElement.appendChild(li);
  });
}

// =========================================================
// LOGIN
// =========================================================
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const kullanici_adi = document.getElementById("username").value.trim();
    const sifre = document.getElementById("password").value.trim();

    if (!kullanici_adi || !sifre) {
      loginMessage.textContent = "Kullanıcı adı ve şifre girin.";
      return;
    }

    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ kullanici_adi, sifre })
      });

      const data = await res.json();

      if (!res.ok) {
        loginMessage.textContent = data.error || "Giriş başarısız.";
        return;
      }

      setSession(data.user, data.token);
      loginMessage.textContent = "Giriş başarılı.";

      await initAfterLogin();
      showSection(getDefaultSection());
    } catch (error) {
      loginMessage.textContent = "Sunucu hatası oluştu.";
      console.error("Login hatası:", error);
    }
  });
}

// =========================================================
// LOGOUT
// =========================================================
logoutBtn.addEventListener("click", () => {
  clearSession();
  renderSession();
});


// =========================================================
// DEPARTMANLAR
// =========================================================
async function loadDepartmanlar() {
  if (!TOKEN || !canManageReferenceData()) return;

  try {
    const { response, data } = await fetchJson("/departmanlar");

    if (!response.ok) {
      handleUnauthorized(response.status);
      console.error("Departmanlar alınamadı:", data);
      return;
    }

    if (departmanSelect) {
      departmanSelect.innerHTML = `<option value="">Departman seç</option>`;

      data.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.departman_adi;
        departmanSelect.appendChild(option);
      });
    }

    renderReferenceList(departmanList, data, {
      labelKey: "departman_adi",
      onEdit: (item) => editDepartman(item),
      onDelete: (item) => deleteDepartman(item)
    });
  } catch (error) {
    console.error("Departman yükleme hatası:", error);
  }
}

// =========================================================
// POZİSYONLAR
// =========================================================
async function loadPozisyonlar() {
  if (!TOKEN || !canManageReferenceData()) return;

  try {
    const { response, data } = await fetchJson("/pozisyonlar");

    if (!response.ok) {
      handleUnauthorized(response.status);
      console.error("Pozisyonlar alınamadı:", data);
      return;
    }

    if (pozisyonSelect) {
      pozisyonSelect.innerHTML = `<option value="">Pozisyon seç</option>`;

      data.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.pozisyon_adi;
        pozisyonSelect.appendChild(option);
      });
    }

    renderReferenceList(pozisyonList, data, {
      labelKey: "pozisyon_adi",
      onEdit: (item) => editPozisyon(item),
      onDelete: (item) => deletePozisyon(item)
    });
  } catch (error) {
    console.error("Pozisyon yükleme hatası:", error);
  }
}

async function editDepartman(item) {
  const nextValue = prompt("Departman adı:", item.departman_adi || "");
  if (nextValue === null) return;

  const departman_adi = nextValue.trim();
  if (!departman_adi) {
    alert("Departman adı boş olamaz.");
    return;
  }

  const { response, data } = await fetchJson(`/departmanlar/${item.id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ departman_adi })
  });

  if (!response.ok) {
    handleUnauthorized(response.status);
    alert(data.error || "Departman güncellenemedi.");
    return;
  }

  if (departmanMessage) {
    departmanMessage.textContent = data.message || "Departman güncellendi.";
  }

  await loadDepartmanlar();
}

async function deleteDepartman(item) {
  if (!confirm(`${item.departman_adi} silinsin mi?`)) return;

  const { response, data } = await fetchJson(`/departmanlar/${item.id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });

  if (!response.ok) {
    handleUnauthorized(response.status);
    alert(data.error || "Departman silinemedi.");
    return;
  }

  if (departmanMessage) {
    departmanMessage.textContent = data.message || "Departman silindi.";
  }

  await loadDepartmanlar();
}

async function editPozisyon(item) {
  const nextValue = prompt("Pozisyon adı:", item.pozisyon_adi || "");
  if (nextValue === null) return;

  const pozisyon_adi = nextValue.trim();
  if (!pozisyon_adi) {
    alert("Pozisyon adı boş olamaz.");
    return;
  }

  const { response, data } = await fetchJson(`/pozisyonlar/${item.id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ pozisyon_adi })
  });

  if (!response.ok) {
    handleUnauthorized(response.status);
    alert(data.error || "Pozisyon güncellenemedi.");
    return;
  }

  if (pozisyonMessage) {
    pozisyonMessage.textContent = data.message || "Pozisyon güncellendi.";
  }

  await loadPozisyonlar();
}

async function deletePozisyon(item) {
  if (!confirm(`${item.pozisyon_adi} silinsin mi?`)) return;

  const { response, data } = await fetchJson(`/pozisyonlar/${item.id}`, {
    method: "DELETE",
    headers: getAuthHeaders()
  });

  if (!response.ok) {
    handleUnauthorized(response.status);
    alert(data.error || "Pozisyon silinemedi.");
    return;
  }

  if (pozisyonMessage) {
    pozisyonMessage.textContent = data.message || "Pozisyon silindi.";
  }

  await loadPozisyonlar();
}

// =========================================================
// PERSONELLERİ GETİR
// =========================================================
async function loadPersoneller() {
  if (!TOKEN) return;

  if (!canManageReferenceData()) {
    fillSelfServicePersonelSelects();
    return;
  }

  try {
    const res = await fetch(`${API}/personeller`, {
      headers: {
        Authorization: `Bearer ${TOKEN}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      handleUnauthorized(res.status);
      console.error("Personeller alınamadı:", data);
      return;
    }

    if (personelList) {
      personelList.innerHTML = "";

      data.forEach((p) => {
        const li = document.createElement("li");
        li.innerHTML = `
          <strong>${p.ad} ${p.soyad}</strong>
          - Sicil: ${p.sicil_no}
          - Departman: ${p.departman_adi || "-"}
          - Pozisyon: ${p.pozisyon_adi || "-"}
          - Maaş: ${p.brut_maas} TL
          - Durum: ${Number(p.aktif_mi) === 1 ? "Aktif" : "Pasif"}
        `;
        personelList.appendChild(li);
      });
    }

    fillPersonelSelects(data);
    fillSelfServicePersonelSelects();
  } catch (error) {
    console.error("Personel listeleme hatası:", error);
  }
}

// =========================================================
// PERSONEL EKLE
// =========================================================
if (personelForm) {
  personelForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!canManageReferenceData()) {
      personelMessage.textContent = "Bu işlem için yetkiniz yok.";
      return;
    }

    const payload = {
      sicil_no: document.getElementById("sicil_no").value.trim(),
      tc_kimlik_no: document.getElementById("tc_kimlik_no").value.trim(),
      ad: document.getElementById("ad").value.trim(),
      soyad: document.getElementById("soyad").value.trim(),
      telefon: document.getElementById("telefon").value.trim(),
      eposta: document.getElementById("eposta").value.trim(),
      adres: document.getElementById("adres").value.trim(),
      departman_id: Number(document.getElementById("departman_id").value),
      pozisyon_id: Number(document.getElementById("pozisyon_id").value),
      ise_giris_tarihi: document.getElementById("ise_giris_tarihi").value,
      brut_maas: Number(document.getElementById("brut_maas").value)
    };

    if (
      !payload.sicil_no ||
      !payload.tc_kimlik_no ||
      !payload.ad ||
      !payload.soyad ||
      !payload.departman_id ||
      !payload.pozisyon_id ||
      !payload.ise_giris_tarihi ||
      !payload.brut_maas
    ) {
      personelMessage.textContent = "Zorunlu alanları doldurun.";
      return;
    }

    try {
      const res = await fetch(`${API}/personeller`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        personelMessage.textContent = data.error || "Personel eklenemedi.";
        return;
      }

      personelMessage.textContent = data.message || "Personel eklendi.";
      personelForm.reset();

      await loadPersoneller();
      await loadDashboard();
    } catch (error) {
      personelMessage.textContent = "Sunucu hatası oluştu.";
      console.error("Personel ekleme hatası:", error);
    }
  });
}

if (departmanForm) {
  departmanForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!canManageReferenceData()) {
      if (departmanMessage) departmanMessage.textContent = "Bu işlem için yetkiniz yok.";
      return;
    }

    const departman_adi = document.getElementById("departman_adi").value.trim();
    if (!departman_adi) {
      departmanMessage.textContent = "Departman adı zorunludur.";
      return;
    }

    const { response, data } = await fetchJson("/departmanlar", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ departman_adi })
    });

    if (!response.ok) {
      handleUnauthorized(response.status);
      departmanMessage.textContent = data.error || "Departman eklenemedi.";
      return;
    }

    departmanMessage.textContent = data.message || "Departman eklendi.";
    departmanForm.reset();
    await loadDepartmanlar();
  });
}

if (pozisyonForm) {
  pozisyonForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!canManageReferenceData()) {
      if (pozisyonMessage) pozisyonMessage.textContent = "Bu işlem için yetkiniz yok.";
      return;
    }

    const pozisyon_adi = document.getElementById("pozisyon_adi").value.trim();
    if (!pozisyon_adi) {
      pozisyonMessage.textContent = "Pozisyon adı zorunludur.";
      return;
    }

    const { response, data } = await fetchJson("/pozisyonlar", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ pozisyon_adi })
    });

    if (!response.ok) {
      handleUnauthorized(response.status);
      pozisyonMessage.textContent = data.error || "Pozisyon eklenemedi.";
      return;
    }

    pozisyonMessage.textContent = data.message || "Pozisyon eklendi.";
    pozisyonForm.reset();
    await loadPozisyonlar();
  });
}

// =========================================================
// İZİN OLUŞTUR
// =========================================================
if (izinForm) {
  izinForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const selectedPersonelId = Number(document.getElementById("izin_personel_id").value);
    const currentPersonelId = Number(USER?.personel_id || 0);

    if (isSelfServicePersonel() && selectedPersonelId !== currentPersonelId) {
      alert("Sadece kendi adınıza izin talebi oluşturabilirsiniz.");
      return;
    }

    const payload = {
      personel_id: selectedPersonelId,
      izin_turu_id: Number(document.getElementById("izin_turu_id").value),
      baslangic_tarihi: document.getElementById("baslangic_tarihi").value,
      bitis_tarihi: document.getElementById("bitis_tarihi").value,
      gun_sayisi: Number(document.getElementById("gun_sayisi").value),
      aciklama: ""
    };

    try {
      const res = await fetch(`${API}/izinler`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "İzin oluşturulamadı.");
        return;
      }

      alert(data.message || "İzin oluşturuldu.");
      izinForm.reset();
      await loadDashboard();
    } catch (error) {
      console.error("İzin oluşturma hatası:", error);
      alert("Sunucu hatası oluştu.");
    }
  });
}

// =========================================================
// PUANTAJ EKLE
// =========================================================
if (puantajForm) {
  puantajForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      personel_id: Number(document.getElementById("p_personel_id").value),
      yil: Number(document.getElementById("yil").value),
      ay: Number(document.getElementById("ay").value),
      toplam_calisma_gunu: 0,
      izinli_gun: 0,
      devamsizlik_gunu: 0,
      fazla_mesai_saat: Number(document.getElementById("mesai").value || 0),
      hafta_sonu_mesai_saat: Number(
        document.getElementById("hafta_sonu").value || 0
      ),
      prim_tutari: Number(document.getElementById("prim").value || 0),
      aciklama: ""
    };

    try {
      const res = await fetch(`${API}/puantajlar`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "Puantaj kaydedilemedi.");
        return;
      }

      alert(data.message || "Puantaj kaydedildi.");
      puantajForm.reset();
    } catch (error) {
      console.error("Puantaj ekleme hatası:", error);
      alert("Sunucu hatası oluştu.");
    }
  });
}

// =========================================================
// BORDRO HESAPLA
// =========================================================
if (bordroForm) {
  bordroForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      personel_id: Number(document.getElementById("b_personel_id").value),
      yil: Number(document.getElementById("b_yil").value),
      ay: Number(document.getElementById("b_ay").value)
    };

    try {
      const res = await fetch(`${API}/bordrolar`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "Bordro hesaplanamadı.");
        return;
      }

      alert(
        `${data.message || "Bordro hesaplandı."} ID: ${data.bordro_id || "-"} | Versiyon: ${data.versiyon || "-"}`
      );
      bordroForm.reset();

      await loadBordrolar();
      await loadDashboard();
    } catch (error) {
      console.error("Bordro hesaplama hatası:", error);
      alert("Sunucu hatası oluştu.");
    }
  });
}

// =========================================================
// BORDROLARI GETİR
// =========================================================
async function loadBordrolar() {
  if (!TOKEN || !bordroList || !canViewOperationalData()) return;

  try {
    const res = await fetch(`${API}/bordrolar`, {
      headers: {
        Authorization: `Bearer ${TOKEN}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      handleUnauthorized(res.status);
      console.error("Bordrolar alınamadı:", data);
      return;
    }

    bordroList.innerHTML = "";

    data.forEach((b) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <strong>#${b.id} ${b.personel_adi || "Personel"}</strong>
        - ${b.yil}/${String(b.ay).padStart(2, "0")}
        - Versiyon: ${b.versiyon_no}
        - Durum: ${b.bordro_durumu || "-"}
        - Net Maaş: ${b.net_maas} TL
        - <button class="primary-btn" data-pdf-id="${b.id}" style="padding:4px 10px; margin-left:6px;">PDF</button>
      `;

      const pdfBtn = li.querySelector("[data-pdf-id]");
      if (pdfBtn) {
        pdfBtn.addEventListener("click", () => {
          openProtectedPdf(`/bordrolar/${b.id}/pdf`, `bordro_${b.id}.pdf`);
        });
      }

      bordroList.appendChild(li);
    });

    fillBordroSelects(data);
  } catch (error) {
    console.error("Bordro listeleme hatası:", error);
  }
}

// =========================================================
// BEKLEYEN İZİNLER
// =========================================================
async function loadBekleyenIzinler() {
  if (!TOKEN || !izinOnayList || !isIzinOnayciRol()) return;

  try {
    const res = await fetch(`${API}/izinler/bekleyen`, {
      headers: {
        Authorization: `Bearer ${TOKEN}`
      }
    });

    const data = await res.json();

    if (!res.ok) {
      handleUnauthorized(res.status);
      izinOnayList.innerHTML = "<li>Bekleyen izinler alınamadı.</li>";
      return;
    }

    izinOnayList.innerHTML = "";

    if (!Array.isArray(data) || data.length === 0) {
      izinOnayList.innerHTML = "<li>Bekleyen izin yok.</li>";
      return;
    }

    data.forEach((item) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <strong>${item.personel_adi || "Personel"}</strong>
        - ${item.izin_turu_adi || "İzin"}
        - ${item.baslangic_tarihi} / ${item.bitis_tarihi}
        - ${item.gun_sayisi} gün
        <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
          <button class="primary-btn" data-approve-id="${item.id}" style="padding:4px 10px;">Onayla</button>
          <button class="danger-btn" data-reject-id="${item.id}" style="padding:4px 10px;">Reddet</button>
        </div>
      `;

      const approveBtn = li.querySelector("[data-approve-id]");
      const rejectBtn = li.querySelector("[data-reject-id]");

      if (approveBtn) {
        approveBtn.addEventListener("click", async () => {
          await mutateIzin(item.id, "onayla");
        });
      }

      if (rejectBtn) {
        rejectBtn.addEventListener("click", async () => {
          const reason = prompt("Reddetme nedeni (isteğe bağlı):", "");
          await mutateIzin(item.id, "reddet", reason || "");
        });
      }

      izinOnayList.appendChild(li);
    });
  } catch (error) {
    console.error("Bekleyen izin yükleme hatası:", error);
    if (izinOnayList) {
      izinOnayList.innerHTML = "<li>Bekleyen izinler yüklenemedi.</li>";
    }
  }
}

async function mutateIzin(id, action, sebep = "") {
  try {
    const res = await fetch(`${API}/izinler/${action}/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(action === "reddet" ? { sebep } : {})
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      handleUnauthorized(res.status);
      alert(data.error || "İzin işlemi başarısız.");
      return;
    }

    alert(data.message || "İşlem tamamlandı.");
    await loadDashboard();
    await loadBekleyenIzinler();
  } catch (error) {
    console.error("İzin güncelleme hatası:", error);
    alert("Sunucu hatası oluştu.");
  }
}

if (personelHistoryForm) {
  personelHistoryForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const personelId = Number(document.getElementById("gecmis_personel_id").value);
    if (!personelId) return;

    if (isSelfServicePersonel() && personelId !== Number(USER.personel_id || 0)) {
      alert("Sadece kendi görev geçmişinizi görüntüleyebilirsiniz.");
      return;
    }

    try {
      const res = await fetch(`${API}/personeller/${personelId}/gorev-gecmisi`, {
        headers: {
          Authorization: `Bearer ${TOKEN}`
        }
      });
      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "Görev geçmişi alınamadı.");
        return;
      }

      personelHistoryList.innerHTML = "";
      data.forEach((g) => {
        const li = document.createElement("li");
        li.textContent = `${g.baslangic_tarihi} - ${g.bitis_tarihi || "Devam"} | ${g.departman_adi || "-"} / ${g.pozisyon_adi || "-"}`;
        personelHistoryList.appendChild(li);
      });
    } catch (error) {
      console.error("Görev geçmişi hatası:", error);
      alert("Görev geçmişi alınamadı.");
    }
  });
}

if (izinBakiyeForm) {
  izinBakiyeForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const personelId = Number(document.getElementById("bakiye_personel_id").value);
    const yil = Number(document.getElementById("bakiye_yil").value);

    if (!personelId || !yil) return;

    if (isSelfServicePersonel() && personelId !== Number(USER.personel_id || 0)) {
      alert("Sadece kendi izin bakiyenizi görüntüleyebilirsiniz.");
      return;
    }

    try {
      const res = await fetch(`${API}/izinler/bakiye/${personelId}/${yil}`, {
        headers: {
          Authorization: `Bearer ${TOKEN}`
        }
      });
      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        izinBakiyeResult.textContent = data.error || "Bakiye alınamadı.";
        return;
      }

      izinBakiyeResult.textContent = `Hak edilen: ${data.hak_edilen_gun} | Devreden: ${data.devreden_gun} | Kullanılan: ${data.kullanilan_gun} | Kalan: ${data.kalan_gun}`;
    } catch (error) {
      console.error("Bakiye sorgu hatası:", error);
      izinBakiyeResult.textContent = "Sunucu hatası oluştu.";
    }
  });
}

if (bordroLockForm) {
  bordroLockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = Number(document.getElementById("lock_bordro_id").value);
    if (!id) return;

    try {
      const res = await fetch(`${API}/bordrolar/${id}/lock`, {
        method: "POST",
        headers: getAuthHeaders()
      });
      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "Bordro kilitlenemedi.");
        return;
      }

      alert(data.message || "Bordro kilitlendi.");
      bordroLockForm.reset();
      await loadBordrolar();
    } catch (error) {
      console.error("Bordro kilitleme hatası:", error);
      alert("Sunucu hatası oluştu.");
    }
  });
}

if (bordroCorrectForm) {
  bordroCorrectForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = Number(document.getElementById("correct_bordro_id").value);
    const reason = document.getElementById("correct_reason").value.trim();

    if (!id || !reason) return;

    try {
      const res = await fetch(`${API}/bordrolar/${id}/correct`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ duzeltme_nedeni: reason })
      });
      const data = await res.json();

      if (!res.ok) {
        handleUnauthorized(res.status);
        alert(data.error || "Bordro düzeltilemedi.");
        return;
      }

      alert(data.message || "Bordro düzeltildi.");
      bordroCorrectForm.reset();
      await loadBordrolar();
    } catch (error) {
      console.error("Bordro düzeltme hatası:", error);
      alert("Sunucu hatası oluştu.");
    }
  });
}

if (aylikRaporForm) {
  aylikRaporForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const yil = Number(document.getElementById("rapor_yil").value);
    const ay = Number(document.getElementById("rapor_ay").value);
    if (!yil || !ay) return;

    await openProtectedPdf(
      `/bordrolar/rapor/aylik-ozet/pdf?yil=${yil}&ay=${ay}`,
      `aylik_bordro_ozet_${yil}_${ay}.pdf`
    );
  });
}

if (sgkRaporForm) {
  sgkRaporForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const yil = Number(document.getElementById("sgk_yil").value);
    if (!yil) return;

    await openProtectedPdf(
      `/bordrolar/rapor/sgk-yillik/pdf?yil=${yil}`,
      `sgk_yillik_ozet_${yil}.pdf`
    );
  });
}

// =========================================================
// DASHBOARD
// =========================================================
async function loadDashboard() {
  if (!TOKEN || !canViewOperationalData()) return;

  try {
    const personelRes = await fetch(`${API}/personeller`, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
    const personelData = await personelRes.json();

    if (!personelRes.ok) {
      handleUnauthorized(personelRes.status);
      return;
    }

    const bordroRes = await fetch(`${API}/bordrolar`, {
      headers: { Authorization: `Bearer ${TOKEN}` }
    });
    const bordroData = await bordroRes.json();

    if (!bordroRes.ok) {
      handleUnauthorized(bordroRes.status);
      return;
    }

    let izinData = [];
    const izinGorebilirRol =
      USER && ["Yönetici", "İK Personeli"].includes(USER.rol);

    if (izinGorebilirRol) {
      const izinRes = await fetch(`${API}/izinler/bekleyen`, {
        headers: { Authorization: `Bearer ${TOKEN}` }
      });
      izinData = await izinRes.json();

      if (!izinRes.ok) {
        handleUnauthorized(izinRes.status);
        return;
      }
    }

    statPersonel.textContent = Array.isArray(personelData)
      ? personelData.length
      : 0;

    statBordro.textContent = Array.isArray(bordroData)
      ? bordroData.length
      : 0;

    statIzin.textContent = Array.isArray(izinData)
      ? izinData.length
      : 0;
  } catch (error) {
    console.error("Dashboard yükleme hatası:", error);
  }
}

// =========================================================
// LOGIN SONRASI INIT
// =========================================================
async function initAfterLogin() {
  renderSession();
  await loadPersoneller();

  if (canManageReferenceData()) {
    await loadDepartmanlar();
    await loadPozisyonlar();
  }

  if (canViewOperationalData()) {
    await loadDashboard();
    await loadBordrolar();
  }

  if (isIzinOnayciRol()) {
    await loadBekleyenIzinler();
  }
}

// =========================================================
// AÇILIŞ
// =========================================================
function init() {

    renderSession();

    const hash =
    window.location.hash.replace("#","");

    if(hash){

        showSection(hash);

    }

    if(TOKEN && USER){

        initAfterLogin();

    }

}


init();