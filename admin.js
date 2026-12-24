
// YÖNETİCİ KONTROLÜ

async function adminKontrol() {
    const { data: sessionData } = await supabaseClient.auth.getSession();

    if (!sessionData.session) {
        window.location.href = "index.html";
        return;
    }

    const user = sessionData.session.user;

    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (error || !profile || profile.role !== "admin") {
        await supabaseClient.auth.signOut();
        window.location.href = "index.html";
        return;
    }

    document.getElementById("adminContent").innerHTML =
        "<h3>Yönetici doğrulandı</h3><p>Yönetim paneline erişimin var.</p>";
}

document.getElementById("logoutButton").addEventListener("click", async function() {
    await supabaseClient.auth.signOut();
    window.location.href = "index.html";
});

adminKontrol();


// BİNA YÖNETİMİ

function binaFormunuAc() {
    document.getElementById("buildingForm").hidden = false;
}

function binaFormunuKapat() {
    document.getElementById("buildingForm").hidden = true;
}

async function binaEkle() {
    const name = document.getElementById("buildingName").value.trim();
    const address = document.getElementById("buildingAddress").value.trim();
    const apartments = Number(document.getElementById("buildingApartments").value);

    if (!name || !address || !Number.isInteger(apartments) || apartments < 1) {
        alert("Lütfen bütün alanları doğru doldurun.");
        return;
    }

    const { error } = await supabaseClient
        .from("buildings")
        .insert({ name, address });

    if (error) {
        alert("Bina kaydedilemedi: " + error.message);
        return;
    }

    alert("Bina başarıyla kaydedildi.");

    document.getElementById("buildingName").value = "";
    document.getElementById("buildingAddress").value = "";
    document.getElementById("buildingApartments").value = "";

    binaFormunuKapat();
    binalariGetir();
    binaSecenekleriniGetir();
    daireleriGetir();
    istatistikleriGuncelle();
    maliBinaSecenekleriniGetir();
}

async function binalariGetir() {
    const { data, error } = await supabaseClient
        .from("buildings")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Bina listesi alınamadı:", error.message);
        return;
    }

    const list = document.getElementById("buildingList");
    list.replaceChildren();

    for (const bina of data) {
        const { count, error: countError } = await supabaseClient
            .from("apartments")
            .select("*", { count: "exact", head: true })
            .eq("building_id", bina.id);

        const row = document.createElement("tr");

        [
            bina.name,
            bina.address,
            countError ? "-" : count
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "-";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => binaSil(bina.id);

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        list.appendChild(row);
    }

    document.getElementById("totalBuildings").textContent = data.length;
    istatistikleriGuncelle();
}


// BİNA SİL

async function binaSil(id) {
    const onay = confirm("Bu binayı silmek istediğinize emin misiniz?");

    if (!onay) return;

    const { count: apartmentCount, error: apartmentError } = await supabaseClient
        .from("apartments")
        .select("*", { count: "exact", head: true })
        .eq("building_id", id);

    if (apartmentError) {
        alert("Daireler kontrol edilemedi: " + apartmentError.message);
        return;
    }

    if (apartmentCount > 0) {
        alert("Bu binaya bağlı daireler var. Önce daireleri kontrol edin. Bina silinmedi.");
        return;
    }

    const { count: transactionCount, error: transactionError } = await supabaseClient
        .from("transactions")
        .select("*", { count: "exact", head: true })
        .eq("building_id", id);

    if (transactionError) {
        alert("Mali kayıtlar kontrol edilemedi: " + transactionError.message);
        return;
    }

    if (transactionCount > 0) {
        alert("Bu binaya bağlı gelir-gider kayıtları var. Bina silinmedi.");
        return;
    }

    const { error } = await supabaseClient
        .from("buildings")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Bina silinemedi: " + error.message);
        return;
    }

    alert("Bina başarıyla silindi.");

    binalariGetir();
    binaSecenekleriniGetir();
    daireleriGetir();
    maliBinaSecenekleriniGetir();
    istatistikleriGuncelle();
}

   


// DAİRE VE SAKİN YÖNETİMİ

function daireFormunuAc() {
    document.getElementById("residentForm").hidden = false;
    binaSecenekleriniGetir();
}

function daireFormunuKapat() {
    document.getElementById("residentForm").hidden = true;
}

async function binaSecenekleriniGetir() {
    const { data, error } = await supabaseClient
        .from("buildings")
        .select("id, name")
        .order("name");

    if (error) {
        alert("Binalar alınamadı: " + error.message);
        return;
    }

    const select = document.getElementById("residentBuilding");
    select.replaceChildren();

    const first = document.createElement("option");
    first.value = "";
    first.textContent = "Bina seçin";
    select.appendChild(first);

    data.forEach(bina => {
        const option = document.createElement("option");
        option.value = bina.id;
        option.textContent = bina.name;
        select.appendChild(option);
    });
}

async function daireEkle() {
    const buildingId = document.getElementById("residentBuilding").value;
    const apartmentNumber = document.getElementById("apartmentNumber").value.trim();
    const floor = Number(document.getElementById("apartmentFloor").value);
    const residentName = document.getElementById("residentName").value.trim();
    const residentPhone = document.getElementById("residentPhone").value.trim();
    const residentType = document.getElementById("residentType").value;

    if (!buildingId || !apartmentNumber || !residentName || !residentType ||
        document.getElementById("apartmentFloor").value === "") {
        alert("Lütfen bütün alanları doldurun.");
        return;
    }

    const { error } = await supabaseClient
        .from("apartments")
        .insert({
            building_id: buildingId,
            apartment_number: apartmentNumber,
            floor: floor,
            resident_name: residentName,
            resident_phone: residentPhone,
            resident_type: residentType
        });

    if (error) {
        alert("Daire kaydedilemedi: " + error.message);
        return;
    }

    alert("Daire ve sakin başarıyla kaydedildi.");

    document.getElementById("apartmentNumber").value = "";
    document.getElementById("apartmentFloor").value = "";
    document.getElementById("residentName").value = "";
    document.getElementById("residentPhone").value = "";
    document.getElementById("residentType").value = "";

    daireFormunuKapat();
    daireleriGetir();
    istatistikleriGuncelle();
}

async function daireleriGetir() {
    const { data, error } = await supabaseClient
        .from("apartments")
        .select(`
            id,
            apartment_number,
            floor,
            resident_name,
            resident_phone,
            resident_type,
            buildings(name)
        `)
        .order("apartment_number");

    const list = document.getElementById("residentList");
    list.replaceChildren();

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Daireler alınamadı: " + error.message;
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Henüz kayıtlı daire bulunmuyor.";
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    data.forEach(daire => {
        const row = document.createElement("tr");

        const values = [
            daire.buildings?.name || "-",
            daire.apartment_number || "-",
            daire.floor ?? "-",
            daire.resident_name || "-",
            daire.resident_phone || "-",
            daire.resident_type || "-"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => daireSil(daire.id);

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);
        list.appendChild(row);
    });

    document.getElementById("totalApartments").textContent = data.length;
}

async function daireSil(id) {
    const onay = confirm("Bu daireyi silmek istediğinize emin misiniz?");
    if (!onay) return;

    const { count, error: countError } = await supabaseClient
        .from("dues")
        .select("*", { count: "exact", head: true })
        .eq("apartment_id", id);

    if (countError) {
        alert("Aidat kayıtları kontrol edilemedi: " + countError.message);
        return;
    }

    if (count > 0) {
        alert("Bu daireye ait aidat kayıtları var. Önce kayıtları kontrol edin.");
        return;
    }

    const { error } = await supabaseClient
        .from("apartments")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Daire silinemedi: " + error.message);
        return;
    }

    alert("Daire başarıyla silindi.");
    daireleriGetir();
    istatistikleriGuncelle();
}

daireleriGetir();
// AİDAT FORMU

async function aidatFormunuAc() {
    document.getElementById("duesForm").hidden = false;

    const { data, error } = await supabaseClient
        .from("buildings")
        .select("id, name");

    if (error) {
        alert("Binalar alınamadı: " + error.message);
        return;
    }

    const select = document.getElementById("duesBuilding");
    select.replaceChildren();

    const first = document.createElement("option");
    first.value = "";
    first.textContent = "Bina seçin";
    select.appendChild(first);

    data.forEach(bina => {
        const option = document.createElement("option");
        option.value = bina.id;
        option.textContent = bina.name;
        select.appendChild(option);
    });
}

function aidatFormunuKapat() {
    document.getElementById("duesForm").hidden = true;
}


// AİDAT EKLEME

async function aidatEkle() {
    const buildingId = document.getElementById("duesBuilding").value;
    const month = document.getElementById("duesMonth").value;
    const amount = Number(document.getElementById("duesAmount").value);

    if (!buildingId || !month || !Number.isFinite(amount) || amount <= 0) {
        alert("Lütfen bütün alanları doğru doldurun.");
        return;
    }

    const { data: apartments, error: apartmentError } = await supabaseClient
        .from("apartments")
        .select("id")
        .eq("building_id", buildingId);

    if (apartmentError) {
        alert("Daireler alınamadı: " + apartmentError.message);
        return;
    }

    if (!apartments || apartments.length === 0) {
        alert("Bu binada kayıtlı daire bulunamadı.");
        return;
    }

    const records = apartments.map(apartment => ({
        apartment_id: apartment.id,
        period: month + "-01",
        amount: amount,
        status: "pending"
    }));

    const { error } = await supabaseClient
        .from("dues")
        .insert(records);

    if (error) {
        alert("Aidat kaydedilemedi: " + error.message);
        return;
    }

    alert("Aidatlar başarıyla oluşturuldu.");

    document.getElementById("duesMonth").value = "";
    document.getElementById("duesAmount").value = "";

    aidatFormunuKapat();
    aidatlariGetir();
    istatistikleriGuncelle();
}


// ÖDEME DURUMUNU DEĞİŞTİR VE GEÇMİŞE KAYDET

async function aidatDurumunuDegistir(id, status) {
    const { data: aidat, error: aidatError } = await supabaseClient
        .from("dues")
        .select("id, amount, period, status, apartments(apartment_number, resident_name, buildings(name))")
        .eq("id", id)
        .single();

    if (aidatError || !aidat) {
        alert("Aidat bilgisi alınamadı: " + (aidatError?.message || ""));
        return;
    }

    if (aidat.status === status) return;

    const { error } = await supabaseClient
        .from("dues")
        .update({ status: status })
        .eq("id", id);

    if (error) {
        alert("Ödeme durumu güncellenemedi: " + error.message);
        return;
    }

    const { data: sessionData } = await supabaseClient.auth.getSession();
    const userId = sessionData.session?.user?.id || null;

    const historyRecord = {
        due_id: aidat.id,
        building_name: aidat.apartments?.buildings?.name || "-",
        apartment_number: aidat.apartments?.apartment_number || "-",
        resident_name: aidat.apartments?.resident_name || "-",
        period: aidat.period,
        action: status,
        amount: Number(aidat.amount),
        recorded_by: userId
    };

    const { error: historyError } = await supabaseClient
        .from("payment_history")
        .insert(historyRecord);

    if (historyError) {
        alert("Aidat güncellendi ancak geçmişe kayıt eklenemedi: " + historyError.message);
    } else {
        alert("Ödeme durumu güncellendi ve geçmişe kaydedildi.");
    }

    aidatlariGetir();
    istatistikleriGuncelle();
    odemeGecmisiniGetir();
}


// AİDAT DÜZENLE

async function aidatDuzenle(id, eskiTutar, eskiDonem) {
    const yeniTutar = prompt("Yeni aidat tutarını girin:", eskiTutar);
    if (yeniTutar === null) return;

    const tutar = Number(yeniTutar);

    if (!Number.isFinite(tutar) || tutar <= 0) {
        alert("Geçerli bir tutar girin.");
        return;
    }

    const yeniDonem = prompt("Yeni dönem (YYYY-AA):", eskiDonem.substring(0, 7));
    if (yeniDonem === null) return;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(yeniDonem)) {
        alert("Dönemi YYYY-AA biçiminde girin.");
        return;
    }

    const { error } = await supabaseClient
        .from("dues")
        .update({
            amount: tutar,
            period: yeniDonem + "-01"
        })
        .eq("id", id);

    if (error) {
        alert("Aidat düzenlenemedi: " + error.message);
        return;
    }

    alert("Aidat başarıyla düzenlendi.");
    aidatlariGetir();
    istatistikleriGuncelle();
}


// AİDAT SİL

async function aidatSil(id) {
    const onay = confirm("Bu aidat kaydını silmek istediğinize emin misiniz?");
    if (!onay) return;

    const { error } = await supabaseClient
        .from("dues")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Aidat silinemedi: " + error.message);
        return;
    }

    alert("Aidat kaydı silindi.");
    aidatlariGetir();
    istatistikleriGuncelle();
    odemeGecmisiniGetir();
}


// AİDATLARI LİSTELE

async function aidatlariGetir() {
    const { data, error } = await supabaseClient
        .from("dues")
        .select("*, apartments(apartment_number, resident_name, buildings(name))")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Aidatlar alınamadı:", error.message);
        return;
    }

    const list = document.getElementById("duesList");
    list.replaceChildren();

    data.forEach(aidat => {
        const row = document.createElement("tr");

        const donem = aidat.period
            ? aidat.period.substring(0, 7).split("-").reverse().join("/")
            : "-";

        [
            aidat.apartments?.buildings?.name || "-",
            aidat.apartments?.apartment_number || "-",
            aidat.apartments?.resident_name || "-",
            donem,
            aidat.amount + " TL",
            aidat.status === "paid" ? "Ödendi" : "Ödenmedi"
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const paymentButton = document.createElement("button");
        paymentButton.textContent = aidat.status === "paid" ? "Ödenmedi yap" : "Ödendi yap";
        paymentButton.onclick = () => {
            aidatDurumunuDegistir(
                aidat.id,
                aidat.status === "paid" ? "pending" : "paid"
            );
        };

        const editButton = document.createElement("button");
        editButton.textContent = "Düzenle";
        editButton.onclick = () => aidatDuzenle(aidat.id, aidat.amount, aidat.period);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => aidatSil(aidat.id);

        actionCell.append(paymentButton, editButton, deleteButton);
        row.appendChild(actionCell);
        list.appendChild(row);
    });
}


// ÖDEME GEÇMİŞİNİ LİSTELE

async function odemeGecmisiniGetir() {
    const list = document.getElementById("paymentHistoryList");

    const { data, error } = await supabaseClient
        .from("payment_history")
        .select("*")
        .order("recorded_at", { ascending: false });

    list.replaceChildren();

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Ödeme geçmişi alınamadı: " + error.message;
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Henüz ödeme geçmişi kaydı bulunmuyor.";
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    data.forEach(record => {
        const row = document.createElement("tr");

        const donem = record.period
            ? record.period.substring(0, 7).split("-").reverse().join("/")
            : "-";

        const tarih = record.recorded_at
            ? new Date(record.recorded_at).toLocaleString("tr-TR")
            : "-";

        [
            record.building_name || "-",
            record.apartment_number || "-",
            record.resident_name || "-",
            donem,
            Number(record.amount).toLocaleString("tr-TR") + " TL",
            record.action === "paid" ? "Ödeme alındı" : "Ödeme geri alındı",
            tarih
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        list.appendChild(row);
    });
}


// AİDAT İSTATİSTİKLERİ

async function istatistikleriGuncelle() {
    const { data: dues, error: duesError } = await supabaseClient
        .from("dues")
        .select("amount, status");

    if (duesError) {
        console.error("Aidat istatistikleri alınamadı:", duesError.message);
        return;
    }

    const { count: apartmentCount, error: apartmentError } = await supabaseClient
        .from("apartments")
        .select("*", { count: "exact", head: true });

    if (!apartmentError) {
        document.getElementById("totalApartments").textContent = apartmentCount;
    }

    const toplamAidat = dues.reduce((sum, item) => sum + Number(item.amount), 0);

    const tahsilat = dues
        .filter(item => item.status === "paid")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const borc = dues
        .filter(item => item.status === "pending")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    document.getElementById("totalDues").textContent =
        toplamAidat.toLocaleString("tr-TR") + " TL";

    document.getElementById("totalDebt").textContent =
        borc.toLocaleString("tr-TR") + " TL";

    document.getElementById("collectedDues").textContent =
        tahsilat.toLocaleString("tr-TR") + " TL";

    document.getElementById("pendingDues").textContent =
        borc.toLocaleString("tr-TR") + " TL";

    document.getElementById("paidDuesCount").textContent =
        dues.filter(item => item.status === "paid").length;

    document.getElementById("unpaidDuesCount").textContent =
        dues.filter(item => item.status === "pending").length;
}


// GELİR-GİDER: BİNA SEÇENEKLERİ

async function maliBinaSecenekleriniGetir() {
    const { data, error } = await supabaseClient
        .from("buildings")
        .select("id, name")
        .order("name");

    if (error) {
        console.error("Mali işlem bina seçenekleri alınamadı:", error.message);
        return;
    }

    const formSelect = document.getElementById("financeBuilding");
    const filterSelect = document.getElementById("financeFilterBuilding");

    formSelect.replaceChildren();
    filterSelect.replaceChildren();

    const emptyFormOption = document.createElement("option");
    emptyFormOption.value = "";
    emptyFormOption.textContent = "Genel işlem / Bina seçilmedi";
    formSelect.appendChild(emptyFormOption);

    const allFilterOption = document.createElement("option");
    allFilterOption.value = "all";
    allFilterOption.textContent = "Tüm binalar";
    filterSelect.appendChild(allFilterOption);

    data.forEach(bina => {
        const formOption = document.createElement("option");
        formOption.value = bina.id;
        formOption.textContent = bina.name;
        formSelect.appendChild(formOption);

        const filterOption = document.createElement("option");
        filterOption.value = bina.id;
        filterOption.textContent = bina.name;
        filterSelect.appendChild(filterOption);
    });
}


// GELİR-GİDER FORMU

async function maliIslemFormunuAc() {
    document.getElementById("financeForm").hidden = false;
    document.getElementById("financeFormTitle").textContent = "Yeni Gelir / Gider Kaydı";
    document.getElementById("transactionId").value = "";
    document.getElementById("financeType").value = "income";
    document.getElementById("financeCategory").value = "Aidat dışı gelir";
    document.getElementById("financeBuilding").value = "";
    document.getElementById("financeDescription").value = "";
    document.getElementById("financeAmount").value = "";
    document.getElementById("financeDate").value =
        new Date().toLocaleDateString("en-CA");

    await maliBinaSecenekleriniGetir();

    document.getElementById("financeForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function maliIslemFormunuKapat() {
    document.getElementById("financeForm").hidden = true;
}


// GELİR-GİDER KAYDET / GÜNCELLE

async function maliIslemKaydet() {
    const id = document.getElementById("transactionId").value;
    const type = document.getElementById("financeType").value;
    const category = document.getElementById("financeCategory").value;
    const buildingId = document.getElementById("financeBuilding").value || null;
    const description = document.getElementById("financeDescription").value.trim();
    const amount = Number(document.getElementById("financeAmount").value);
    const transactionDate = document.getElementById("financeDate").value;

    if (!["income", "expense"].includes(type)) {
        alert("İşlem türünü seçin.");
        return;
    }

    if (!category || !description || !transactionDate ||
        !Number.isFinite(amount) || amount <= 0) {
        alert("Lütfen bütün alanları doğru doldurun.");
        return;
    }

    const record = {
        type,
        category,
        building_id: buildingId,
        description,
        amount,
        transaction_date: transactionDate
    };

    const button = document.getElementById("financeSaveButton");
    button.disabled = true;
    button.textContent = "Kaydediliyor...";

    let result;

    if (id) {
        result = await supabaseClient
            .from("transactions")
            .update(record)
            .eq("id", id);
    } else {
        result = await supabaseClient
            .from("transactions")
            .insert(record);
    }

    button.disabled = false;
    button.textContent = "Kaydet";

    if (result.error) {
        alert("Mali işlem kaydedilemedi: " + result.error.message);
        return;
    }

    alert(id ? "Mali işlem güncellendi." : "Mali işlem başarıyla kaydedildi.");

    maliIslemFormunuKapat();
    maliIslemleriGetir();
}


// GELİR-GİDER DÜZENLE

async function maliIslemDuzenle(id) {
    const { data, error } = await supabaseClient
        .from("transactions")
        .select("*")
        .eq("id", id)
        .single();

    if (error || !data) {
        alert("İşlem bilgisi alınamadı: " + (error?.message || ""));
        return;
    }

    await maliBinaSecenekleriniGetir();

    document.getElementById("transactionId").value = data.id;
    document.getElementById("financeType").value = data.type;
    document.getElementById("financeCategory").value = data.category;
    document.getElementById("financeBuilding").value = data.building_id || "";
    document.getElementById("financeDescription").value = data.description;
    document.getElementById("financeAmount").value = data.amount;
    document.getElementById("financeDate").value = data.transaction_date;

    document.getElementById("financeFormTitle").textContent = "Gelir / Gider Kaydını Düzenle";
    document.getElementById("financeForm").hidden = false;

    document.getElementById("financeForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// GELİR-GİDER SİL

async function maliIslemSil(id) {
    const onay = confirm("Bu gelir / gider kaydını silmek istediğinize emin misiniz?");
    if (!onay) return;

    const { error } = await supabaseClient
        .from("transactions")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Kayıt silinemedi: " + error.message);
        return;
    }

    alert("Mali işlem silindi.");
    maliIslemleriGetir();
}


// FİLTRELERİ TEMİZLE

function maliFiltreleriTemizle() {
    document.getElementById("financeFilterType").value = "all";
    document.getElementById("financeFilterBuilding").value = "all";
    document.getElementById("financeFilterMonth").value = "";

    maliIslemleriGetir();
}


// GELİR-GİDER LİSTESİ VE İSTATİSTİKLER

async function maliIslemleriGetir() {
    const list = document.getElementById("financeList");

    let query = supabaseClient
        .from("transactions")
        .select("*, buildings(name)")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false });

    const typeFilter = document.getElementById("financeFilterType").value;
    const buildingFilter = document.getElementById("financeFilterBuilding").value;
    const monthFilter = document.getElementById("financeFilterMonth").value;

    if (typeFilter !== "all") {
        query = query.eq("type", typeFilter);
    }

    if (buildingFilter !== "all") {
        if (buildingFilter === "") {
            query = query.is("building_id", null);
        } else {
            query = query.eq("building_id", buildingFilter);
        }
    }

    if (monthFilter) {
        const [year, month] = monthFilter.split("-").map(Number);
        const lastDay = new Date(year, month, 0).getDate();
        const startDate = `${monthFilter}-01`;
        const endDate = `${monthFilter}-${String(lastDay).padStart(2, "0")}`;

        query = query
            .gte("transaction_date", startDate)
            .lte("transaction_date", endDate);
    }

    const { data, error } = await query;

    if (error) {
        console.error("Mali işlemler alınamadı:", error.message);
        list.replaceChildren();

        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Kayıtlar alınamadı: " + error.message;
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    list.replaceChildren();

    let totalIncome = 0;
    let totalExpense = 0;

    data.forEach(item => {
        if (item.type === "income") {
            totalIncome += Number(item.amount);
        } else if (item.type === "expense") {
            totalExpense += Number(item.amount);
        }

        const row = document.createElement("tr");

        const tarih = item.transaction_date
            ? new Date(item.transaction_date + "T00:00:00").toLocaleDateString("tr-TR")
            : "-";

        const values = [
            item.type === "income" ? "Gelir" : "Gider",
            item.category || "-",
            item.buildings?.name || "Genel",
            item.description || "-",
            Number(item.amount).toLocaleString("tr-TR") + " TL",
            tarih
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Düzenle";
        editButton.onclick = () => maliIslemDuzenle(item.id);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => maliIslemSil(item.id);

        actionCell.append(editButton, deleteButton);
        row.appendChild(actionCell);
        list.appendChild(row);
    });

    if (data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.textContent = "Bu filtrelere uygun mali işlem bulunamadı.";
        row.appendChild(cell);
        list.appendChild(row);
    }

    document.getElementById("totalIncome").textContent =
        totalIncome.toLocaleString("tr-TR") + " TL";

    document.getElementById("totalExpense").textContent =
        totalExpense.toLocaleString("tr-TR") + " TL";

    document.getElementById("totalBalance").textContent =
        (totalIncome - totalExpense).toLocaleString("tr-TR") + " TL";
}


// SAYFA AÇILIŞI

aidatlariGetir();
istatistikleriGuncelle();
odemeGecmisiniGetir();
maliBinaSecenekleriniGetir();
maliIslemleriGetir();
// ======================================
// DUYURU YÖNETİMİ
// ======================================

async function duyuruFormunuAc() {
    document.getElementById("announcementForm").hidden = false;

    const select = document.getElementById("announcementBuilding");

    const { data, error } = await supabaseClient
        .from("buildings")
        .select("id, name")
        .order("name");

    if (error) {
        alert("Binalar alınamadı: " + error.message);
        return;
    }

    select.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "Bütün binalar";
    select.appendChild(allOption);

    data.forEach(bina => {
        const option = document.createElement("option");
        option.value = bina.id;
        option.textContent = bina.name;
        select.appendChild(option);
    });
}

function duyuruFormunuKapat() {
    document.getElementById("announcementForm").hidden = true;
}

async function duyuruEkle() {
    const buildingId =
        document.getElementById("announcementBuilding").value || null;

    const title =
        document.getElementById("announcementTitle").value.trim();

    const content =
        document.getElementById("announcementContent").value.trim();

    if (!title || !content) {
        alert("Duyuru başlığı ve içeriği zorunludur.");
        return;
    }

    const { error } = await supabaseClient
        .from("resident_announcements")
        .insert({
            building_id: buildingId,
            title: title,
            content: content
        });

    if (error) {
        alert("Duyuru yayınlanamadı: " + error.message);
        return;
    }

    alert("Duyuru başarıyla yayınlandı.");

    document.getElementById("announcementTitle").value = "";
    document.getElementById("announcementContent").value = "";

    duyuruFormunuKapat();
    duyurulariGetir();
}

async function duyurulariGetir() {
    const list = document.getElementById("announcementList");

    const { data, error } = await supabaseClient
        .from("resident_announcements")
        .select("id, title, content, building_id, created_at, buildings(name)")
        .order("created_at", { ascending: false });

    list.replaceChildren();

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "Duyurular alınamadı: " + error.message;
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = "Henüz duyuru yayınlanmamış.";
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    data.forEach(duyuru => {
        const row = document.createElement("tr");

        const values = [
            duyuru.title,
            duyuru.building_id
                ? duyuru.buildings?.name || "-"
                : "Bütün binalar",
            duyuru.content,
            new Date(duyuru.created_at).toLocaleString("tr-TR")
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value || "-";
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => duyuruSil(duyuru.id);

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        list.appendChild(row);
    });
}

async function duyuruSil(id) {
    const onay = confirm("Bu duyuruyu silmek istediğinize emin misiniz?");

    if (!onay) return;

    const { error } = await supabaseClient
        .from("resident_announcements")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Duyuru silinemedi: " + error.message);
        return;
    }

    alert("Duyuru silindi.");
    duyurulariGetir();
}


// ======================================
// BAKIM VE ARIZA TALEPLERİ
// ======================================

async function sakinTalepleriniGetir() {
    const list = document.getElementById("residentRequestList");

    const { data, error } = await supabaseClient
        .from("resident_requests")
        .select(`
            id,
            apartment_id,
            category,
            description,
            status,
            created_at,
            apartments(
                apartment_number,
                resident_name,
                buildings(name)
            )
        `)
        .order("created_at", { ascending: false });

    list.replaceChildren();

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "Talepler alınamadı: " + error.message;
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 8;
        cell.textContent = "Henüz sakin talebi bulunmuyor.";
        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    data.forEach(talep => {
        const row = document.createElement("tr");

        const daire = talep.apartments || {};

        const values = [
            daire.buildings?.name || "-",
            daire.apartment_number || "-",
            daire.resident_name || "-",
            talep.category || "-",
            talep.description || "-",
            new Date(talep.created_at).toLocaleString("tr-TR")
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // DURUM SEÇİMİ
        const statusCell = document.createElement("td");

        const statusSelect = document.createElement("select");

        const statuses = [
            { value: "pending", label: "Beklemede" },
            { value: "in_progress", label: "İşlemde" },
            { value: "completed", label: "Tamamlandı" },
            { value: "rejected", label: "Reddedildi" }
        ];

        statuses.forEach(status => {
            const option = document.createElement("option");
            option.value = status.value;
            option.textContent = status.label;

            if (talep.status === status.value) {
                option.selected = true;
            }

            statusSelect.appendChild(option);
        });

        statusSelect.onchange = () => {
            talepDurumunuGuncelle(talep.id, statusSelect.value);
        };

        statusCell.appendChild(statusSelect);
        row.appendChild(statusCell);

        // SİLME BUTONU
        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";
        deleteButton.onclick = () => talepSil(talep.id);

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        list.appendChild(row);
    });
}


// TALEP DURUMUNU GÜNCELLE

async function talepDurumunuGuncelle(id, status) {
    const { error } = await supabaseClient
        .from("resident_requests")
        .update({ status: status })
        .eq("id", id);

    if (error) {
        alert("Talep durumu güncellenemedi: " + error.message);
        sakinTalepleriniGetir();
        return;
    }

    alert("Talep durumu güncellendi.");
    sakinTalepleriniGetir();
}


// TALEP SİL

async function talepSil(id) {
    const onay = confirm("Bu talebi silmek istediğinize emin misiniz?");

    if (!onay) return;

    const { error } = await supabaseClient
        .from("resident_requests")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Talep silinemedi: " + error.message);
        return;
    }

    alert("Talep silindi.");
    sakinTalepleriniGetir();
}


// ======================================
// YENİ ÖZELLİKLERİ SAYFA AÇILIŞINDA YÜKLE
// ======================================

duyurulariGetir();
sakinTalepleriniGetir();
// ======================================
// GELEN İLETİŞİM MESAJLARI
// ======================================

async function iletisimMesajlariniGetir() {
    const list = document.getElementById("contactMessagesList");

    if (!list) return;

    list.replaceChildren();

    const { data, error } = await supabaseClient
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Mesajlar alınamadı: " + error.message;

        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Henüz iletişim mesajı bulunmuyor.";

        row.appendChild(cell);
        list.appendChild(row);
        return;
    }

    data.forEach(mesaj => {
        const row = document.createElement("tr");

        const tarih = mesaj.created_at
            ? new Date(mesaj.created_at).toLocaleString("tr-TR")
            : "-";

        const values = [
            mesaj.name || "-",
            mesaj.email || "-",
            mesaj.phone || "-",
            mesaj.subject || "-",
            mesaj.message || "-",
            tarih
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // MESAJ DURUMU
        const statusCell = document.createElement("td");
        const statusSelect = document.createElement("select");

        const statuses = [
            { value: "new", label: "Yeni" },
            { value: "read", label: "Okundu" },
            { value: "answered", label: "Cevaplandı" }
        ];

        statuses.forEach(status => {
            const option = document.createElement("option");

            option.value = status.value;
            option.textContent = status.label;
            option.selected = mesaj.status === status.value;

            statusSelect.appendChild(option);
        });

        statusSelect.onchange = () => {
            iletisimMesajiDurumunuGuncelle(
                mesaj.id,
                statusSelect.value
            );
        };

        statusCell.appendChild(statusSelect);
        row.appendChild(statusCell);

        list.appendChild(row);
    });
}


// MESAJ DURUMUNU GÜNCELLE

async function iletisimMesajiDurumunuGuncelle(id, status) {
    const { error } = await supabaseClient
        .from("contact_messages")
        .update({ status: status })
        .eq("id", id);

    if (error) {
        alert("Mesaj durumu güncellenemedi: " + error.message);
        iletisimMesajlariniGetir();
        return;
    }

    alert("Mesaj durumu güncellendi.");
    iletisimMesajlariniGetir();
}


// SAYFA AÇILIŞINDA MESAJLARI GETİR

iletisimMesajlariniGetir();
