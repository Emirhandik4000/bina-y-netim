let residentUser = null;
let residentApartment = null;
let residentDues = [];

document.addEventListener("DOMContentLoaded", async () => {
    document.getElementById("residentLoginForm")
        .addEventListener("submit", girisYap);

    document.getElementById("requestForm")
        .addEventListener("submit", talepOlustur);

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        alert("Oturum kontrol edilemedi: " + error.message);
        return;
    }

    if (data.session) {
        await paneliYukle(data.session.user);
    }
});

async function girisYap(e) {
    e.preventDefault();

    const email = document.getElementById("residentEmail").value.trim();
    const password = document.getElementById("residentPassword").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Giriş yapılıyor...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = "Giriş başarısız: " + error.message;
        return;
    }

    await paneliYukle(data.user);
}

async function cikisYap() {
    await supabaseClient.auth.signOut();
    window.location.reload();
}

async function paneliYukle(user) {
    residentUser = user;

    document.getElementById("loginArea").style.display = "none";
    document.getElementById("residentPanel").style.display = "block";

    const { data: apartment, error } = await supabaseClient
        .from("apartments")
        .select(`
            id,
            apartment_number,
            floor,
            resident_name,
            resident_phone,
            resident_type,
            building_id,
            buildings(name,address)
        `)
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        alert("Daire bilgisi alınamadı: " + error.message);
        return;
    }

    if (!apartment) {
        document.getElementById("welcomeText").textContent =
            "Hesabınız henüz bir daireyle eşleştirilmemiş. Yöneticiyle iletişime geçin.";
        document.getElementById("apartmentInfo").textContent =
            "Daire hesabınıza tanımlanmamış.";
        document.getElementById("duesInfo").textContent = "-";
        document.getElementById("paymentInfo").textContent = "-";
        document.getElementById("announcementInfo").textContent = "-";
        document.getElementById("myRequests").textContent = "-";
        document.getElementById("requestForm").style.display = "none";
        return;
    }

    residentApartment = apartment;

    document.getElementById("welcomeText").textContent =
        "Hoş geldiniz, " + (apartment.resident_name || user.email);

    document.getElementById("apartmentInfo").innerHTML = `
        <p><strong>Bina:</strong> ${guvenliMetin(apartment.buildings?.name || "-")}</p>
        <p><strong>Adres:</strong> ${guvenliMetin(apartment.buildings?.address || "-")}</p>
        <p><strong>Daire:</strong> ${guvenliMetin(apartment.apartment_number)}</p>
        <p><strong>Kat:</strong> ${guvenliMetin(apartment.floor ?? "-")}</p>
        <p><strong>Sakin:</strong> ${guvenliMetin(apartment.resident_name || "-")}</p>
        <p><strong>Telefon:</strong> ${guvenliMetin(apartment.resident_phone || "-")}</p>
        <p><strong>Durum:</strong> ${guvenliMetin(apartment.resident_type || "-")}</p>
    `;

    await Promise.all([
        aidatlariGetir(),
        duyurulariGetir(),
        talepleriGetir()
    ]);
}

async function aidatlariGetir() {
    const { data, error } = await supabaseClient
        .from("dues")
        .select("id, amount, period, status")
        .eq("apartment_id", residentApartment.id)
        .order("period", { ascending: false });

    const area = document.getElementById("duesInfo");

    if (error) {
        area.textContent = "Aidatlar alınamadı: " + error.message;
        return;
    }

    residentDues = data || [];

    if (!residentDues.length) {
        area.textContent = "Henüz aidat kaydı bulunmuyor.";
        document.getElementById("paymentInfo").textContent =
            "Henüz ödeme geçmişi bulunmuyor.";
        return;
    }

    const totalDebt = residentDues
        .filter(x => x.status === "pending")
        .reduce((sum, x) => sum + Number(x.amount), 0);

    let html = `
        <p><strong>Toplam bekleyen borç:</strong> ${para(totalDebt)} TL</p>
        <table class="data-table">
            <thead>
                <tr>
                    <th>Dönem</th>
                    <th>Tutar</th>
                    <th>Durum</th>
                </tr>
            </thead>
            <tbody>
    `;

    residentDues.forEach(due => {
        html += `
            <tr>
                <td>${guvenliMetin(due.period)}</td>
                <td>${para(due.amount)} TL</td>
                <td class="${due.status === "paid" ? "status-paid" : "status-pending"}">
                    ${due.status === "paid" ? "Ödendi" : "Ödenmedi"}
                </td>
            </tr>
        `;
    });

    html += "</tbody></table>";
    area.innerHTML = html;

    await odemeGecmisiniGetir();
}

async function odemeGecmisiniGetir() {
    const area = document.getElementById("paymentInfo");
    const dueIds = residentDues.map(x => x.id);

    if (!dueIds.length) {
        area.textContent = "Ödeme geçmişi bulunmuyor.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("payment_history")
        .select("id, period, amount, action, recorded_at")
        .in("due_id", dueIds)
        .order("recorded_at", { ascending: false });

    if (error) {
        area.textContent = "Ödeme geçmişi alınamadı: " + error.message;
        return;
    }

    if (!data || !data.length) {
        area.textContent = "Henüz ödeme geçmişi bulunmuyor.";
        return;
    }

    let html = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Tarih</th>
                    <th>Dönem</th>
                    <th>Tutar</th>
                    <th>İşlem</th>
                </tr>
            </thead>
            <tbody>
    `;

    data.forEach(item => {
        html += `
            <tr>
                <td>${tarihFormatla(item.recorded_at)}</td>
                <td>${guvenliMetin(item.period || "-")}</td>
                <td>${para(item.amount)} TL</td>
                <td>${item.action === "paid" ? "Ödeme alındı" : "Ödeme geri alındı"}</td>
            </tr>
        `;
    });

    html += "</tbody></table>";
    area.innerHTML = html;
}

async function duyurulariGetir() {
    const area = document.getElementById("announcementInfo");

    const { data, error } = await supabaseClient
        .from("resident_announcements")
        .select("id, title, content, created_at")
        .order("created_at", { ascending: false });

    if (error) {
        area.textContent = "Duyurular alınamadı: " + error.message;
        return;
    }

    if (!data || !data.length) {
        area.textContent = "Henüz duyuru bulunmuyor.";
        return;
    }

    area.innerHTML = data.map(item => `
        <article style="border-bottom:1px solid #ddd;padding:12px 0;">
            <h3>${guvenliMetin(item.title)}</h3>
            <p>${guvenliMetin(item.content)}</p>
            <small>${tarihFormatla(item.created_at)}</small>
        </article>
    `).join("");
}

async function talepOlustur(e) {
    e.preventDefault();

    if (!residentApartment) {
        alert("Daire hesabınıza tanımlanmamış.");
        return;
    }

    const category = document.getElementById("requestCategory").value;
    const description = document.getElementById("requestDescription").value.trim();
    const message = document.getElementById("requestMessage");

    if (!category || !description) {
        message.textContent = "Lütfen tüm alanları doldurun.";
        return;
    }

    const { error } = await supabaseClient
        .from("resident_requests")
        .insert({
            apartment_id: residentApartment.id,
            category,
            description
        });

    if (error) {
        message.textContent = "Talep oluşturulamadı: " + error.message;
        return;
    }

    message.textContent = "Talebiniz başarıyla oluşturuldu.";
    document.getElementById("requestForm").reset();

    await talepleriGetir();
}

async function talepleriGetir() {
    const area = document.getElementById("myRequests");

    const { data, error } = await supabaseClient
        .from("resident_requests")
        .select("id, category, description, status, created_at")
        .eq("apartment_id", residentApartment.id)
        .order("created_at", { ascending: false });

    if (error) {
        area.textContent = "Talepler alınamadı: " + error.message;
        return;
    }

    if (!data || !data.length) {
        area.textContent = "Henüz talep oluşturmadınız.";
        return;
    }

    area.innerHTML = data.map(item => `
        <article style="border-bottom:1px solid #ddd;padding:12px 0;">
            <strong>${guvenliMetin(item.category)}</strong>
            <p>${guvenliMetin(item.description)}</p>
            <small>
                Durum: ${guvenliMetin(durumMetni(item.status))}
                | ${tarihFormatla(item.created_at)}
            </small>
        </article>
    `).join("");
}

function durumMetni(status) {
    const durumlar = {
        pending: "Beklemede",
        in_progress: "İşlemde",
        completed: "Tamamlandı",
        rejected: "Reddedildi"
    };

    return durumlar[status] || status || "Beklemede";
}

function para(value) {
    return Number(value || 0).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function tarihFormatla(value) {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("tr-TR");
}

function guvenliMetin(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}