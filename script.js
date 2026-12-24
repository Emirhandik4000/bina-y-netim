
function mesajGoster() {
    alert("Bizimle iletişime geçtiğiniz için teşekkürler!");
}
document.getElementById("adminForm")?.addEventListener("submit", async function(e) {
    e.preventDefault();

    const email = document.getElementById("adminEmail").value;
    const password = document.getElementById("adminPassword").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Giriş yapılıyor...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        message.textContent = "Giriş başarısız: " + error.message;
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

    if (profileError || profile.role !== "admin") {
        await supabaseClient.auth.signOut();
        message.textContent = "Yönetici yetkiniz bulunmuyor.";
        return;
    }
message.textContent = "Giriş başarılı, yönlendiriliyor...";
    window.location.href = "admin.html";
});


function binaFormunuAc() {
    document.getElementById("buildingForm").hidden = false;
}

function binaFormunuKapat() {
    document.getElementById("buildingForm").hidden = true;
}

function binaEkle() {
    const name = document.getElementById("buildingName").value.trim();
    const address = document.getElementById("buildingAddress").value.trim();
    const apartments = document.getElementById("buildingApartments").value;

    if (!name || !address || !apartments || Number(apartments) < 1) {
        alert("Lütfen bütün alanları doğru şekilde doldurun.");
        return;
    }

    const row = document.createElement("tr");

    [name, address, apartments, "Demo kayıt"].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    document.getElementById("buildingList").appendChild(row);

    document.getElementById("buildingName").value = "";
    document.getElementById("buildingAddress").value = "";
    document.getElementById("buildingApartments").value = "";

    binaFormunuKapat();
}
/* DAİRE VE SAKİN İŞLEMLERİ */
function daireFormunuAc() {
    document.getElementById("residentForm").hidden = false;
}

function daireFormunuKapat() {
    document.getElementById("residentForm").hidden = true;
}

function daireEkle() {
    const fields = [
        "residentBuilding",
        "apartmentNumber",
        "apartmentFloor",
        "residentName",
        "residentPhone",
        "residentType"
    ];

    const values = fields.map(id =>
        document.getElementById(id).value.trim()
    );

    if (values.some(value => !value)) {
        alert("Lütfen bütün alanları doldurun.");
        return;
    }

    const row = document.createElement("tr");

    values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    document.getElementById("residentList").appendChild(row);

    fields.forEach(id => {
        document.getElementById(id).value = "";
    });

    daireFormunuKapat();
}
/* AİDAT İŞLEMLERİ */
function aidatFormunuAc() {
    document.getElementById("duesForm").hidden = false;
}

function aidatFormunuKapat() {
    document.getElementById("duesForm").hidden = true;
}

function aidatEkle() {
    const building = document.getElementById("duesBuilding").value.trim();
    const apartment = document.getElementById("duesApartment").value.trim();
    const amount = Number(document.getElementById("duesAmount").value);
    const month = document.getElementById("duesMonth").value;
    const status = document.getElementById("duesStatus").value;

    if (!building || !apartment || !month ||
        document.getElementById("duesAmount").value === "" ||
        !Number.isFinite(amount) || amount <= 0) {
        alert("Lütfen bilgileri doğru şekilde doldurun.");
        return;
    }

    const row = document.createElement("tr");

    [building, apartment, amount.toLocaleString("tr-TR") + " TL", month, status]
        .forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

    document.getElementById("duesList").appendChild(row);

    ["duesBuilding", "duesApartment", "duesAmount", "duesMonth"]
        .forEach(id => document.getElementById(id).value = "");

    aidatFormunuKapat();
}
/* GELİR VE GİDER İŞLEMLERİ */
let maliIslemler = [];

function maliFormuAc() {
    document.getElementById("financeForm").hidden = false;
}

function maliFormuKapat() {
    document.getElementById("financeForm").hidden = true;
}

function maliIslemEkle() {
    const type = document.getElementById("financeType").value;
    const building = document.getElementById("financeBuilding").value.trim();
    const description = document.getElementById("financeDescription").value.trim();
    const amountInput = document.getElementById("financeAmount").value;
    const amount = Number(amountInput);
    const date = document.getElementById("financeDate").value;

    if (!building || !description || !date ||
        amountInput === "" || !Number.isFinite(amount) || amount <= 0) {
        alert("Lütfen bütün alanları doğru doldurun.");
        return;
    }

    maliIslemler.push({ type, building, description, amount, date });

    maliTabloyuGuncelle();
    maliFormuKapat();

    ["financeBuilding", "financeDescription", "financeAmount", "financeDate"]
        .forEach(id => document.getElementById(id).value = "");
}

function maliTabloyuGuncelle() {
    const list = document.getElementById("financeList");
    list.replaceChildren();

    let income = 0;
    let expense = 0;

    maliIslemler.forEach(item => {
        if (item.type === "Gelir") income += item.amount;
        else expense += item.amount;

        const row = document.createElement("tr");

        [
            item.type,
            item.building,
            item.description,
            item.amount.toLocaleString("tr-TR") + " TL",
            item.date
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        list.appendChild(row);
    });

    document.getElementById("totalIncome").textContent =
        income.toLocaleString("tr-TR") + " TL";

    document.getElementById("totalExpense").textContent =
        expense.toLocaleString("tr-TR") + " TL";

    document.getElementById("totalBalance").textContent =
        (income - expense).toLocaleString("tr-TR") + " TL";
}
// DUYURU YÖNETİMİ

function duyuruFormuAc() {
    document.getElementById("announcementForm").hidden = false;
}

function duyuruFormuKapat() {
    document.getElementById("announcementForm").hidden = true;
}

function duyuruEkle() {
    const title = document.getElementById("announcementTitle").value.trim();
    const content = document.getElementById("announcementText").value.trim();
    const date = document.getElementById("announcementDate").value;

    if (!title || !content || !date) {
        alert("Lütfen bütün alanları doldurun.");
        return;
    }

    const item = document.createElement("div");
    item.className = "announcement-item";

    const heading = document.createElement("h3");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = content;

    const dateText = document.createElement("small");
    dateText.textContent = date;

    item.append(heading, paragraph, dateText);

    const list = document.getElementById("announcementList");

    if (list.querySelector("p")) {
        list.replaceChildren();
    }

    list.prepend(item);

    ["announcementTitle", "announcementText", "announcementDate"]
        .forEach(id => document.getElementById(id).value = "");

    duyuruFormuKapat();
}


// BAKIM TALEPLERİ

function bakimFormuAc() {
    document.getElementById("maintenanceForm").hidden = false;
}

function bakimFormuKapat() {
    document.getElementById("maintenanceForm").hidden = true;
}

function bakimTalebiEkle() {
    const building = document.getElementById("maintenanceBuilding").value.trim();
    const apartment = document.getElementById("maintenanceApartment").value.trim();
    const category = document.getElementById("maintenanceCategory").value;
    const description = document.getElementById("maintenanceDescription").value.trim();

    if (!building || !apartment || !category || !description) {
        alert("Lütfen bütün alanları doldurun.");
        return;
    }

    const row = document.createElement("tr");

    [building, apartment, category, description, "Bekliyor"]
        .forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

    document.getElementById("maintenanceList").appendChild(row);

    [
        "maintenanceBuilding",
        "maintenanceApartment",
        "maintenanceCategory",
        "maintenanceDescription"
    ].forEach(id => document.getElementById(id).value = "");

    bakimFormuKapat();
}
// İLETİŞİM FORMU - SUPABASE BAĞLANTISI

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const submitButton = document.getElementById("contactSubmit");
        const statusMessage = document.getElementById("contactStatus");

        const name = document.getElementById("contactName").value.trim();
        const email = document.getElementById("contactEmail").value.trim();
        const phone = document.getElementById("contactPhone").value.trim();
        const subject = document.getElementById("contactSubject").value.trim();
        const message = document.getElementById("contactMessage").value.trim();

        submitButton.disabled = true;
        submitButton.textContent = "Gönderiliyor...";
        statusMessage.textContent = "";

        try {
            const { error } = await supabaseClient
                .from("contact_messages")
                .insert([{
                    name: name,
                    email: email,
                    phone: phone,
                    subject: subject,
                    message: message
                }]);

            if (error) {
                throw error;
            }

            statusMessage.textContent = "Mesajınız başarıyla gönderildi.";
            statusMessage.style.color = "#15803d";

            contactForm.reset();

        } catch (error) {
            console.error("İletişim formu hatası:", error);

            statusMessage.textContent =
                "Mesaj gönderilemedi. Lütfen tekrar deneyin.";

            statusMessage.style.color = "#dc2626";

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Mesajı Gönder";
        }
    });
}