/* ==========================================================================
   GASSP ENTERPRISE PORTAL - DATA STORE MOCKUP
   Client-side database to enable realistic search, filtering, and data edits
   ========================================================================== */

const RESEARCH_TYPES = [
    "أسقاط معاش",
    "تأكيد أستحقاق",
    "بحث محافظات",
    "متقاعد متوفي",
    "أضافة مستفيد",
    "استبعاد مستفيد",
    "تقسيم معاش",
    "ضم حصة",
    "معاينة متقاعد"
];

const GOVERNORATES = {
    "Sana'a": ["Al-Sabeen", "Al-Wahdah", "Al-Tahrir", "Bani Al-Harith"],
    "Aden": ["Crater", "Khormaksar", "Tawahi", "Al-Mualla"],
    "Taiz": ["Al-Qahirah", "Salh", "Al-Mudhaffar"],
    "Hadramout": ["Mukalla", "Say'un", "Ash-Shihr"],
    "Hodeidah": ["Al-Hali", "Al-Hawak", "Al-Mina"],
    "Ibb": ["Al-Mashannah", "Al-Dhihar"]
};

const PAYMENT_AUTHORITIES = [
    "General Post Office",
    "CAC Bank (Cooperative & Agricultural Credit)",
    "Kuraimi Express Bank",
    "Tadhamon Islamic Bank",
    "Yemen Bank for Reconstruction & Development",
    "National Bank of Yemen"
];

const GOVERNORATE_BRANCHES = [
    "Sana'a Head Office",
    "Aden Branch Office",
    "Taiz Branch Office",
    "Hadramout Branch Office",
    "Hodeidah Branch Office",
    "Ibb Branch Office",
    "Abyan Branch Office"
];

// Initial Retiree Mock Data (20 records)
let retirees = [
    {
        insuranceNumber: "100234567",
        name: "Ahmed Ali Salem Al-Awlaqi",
        employerName: "Ministry of Education",
        researchType: "تأكيد أستحقاق",
        deceasedMotherName: "Fatima Saleh Al-Awlaqi",
        paymentAuthority: "General Post Office",
        governorateBranch: "Sana'a Head Office",
        linkingNumber: "80012345",
        category: "Living",
        dob: "1954-04-12",
        dod: null,
        addressGovernorate: "Sana'a",
        addressDistrict: "Al-Sabeen",
        addressStreetHouse: "Hadda Street, House 14",
        status: "Eligible"
    },
    {
        insuranceNumber: "100456123",
        name: "Fatima Hassan Naji Al-Suraimi",
        employerName: "Ministry of Health & Population",
        researchType: "متقاعد متوفي",
        deceasedMotherName: "Amina Yehya Al-Mikhlafi",
        paymentAuthority: "CAC Bank (Cooperative & Agricultural Credit)",
        governorateBranch: "Taiz Branch Office",
        linkingNumber: "80023456",
        category: "Heirs",
        dob: "1958-08-23",
        dod: "2024-05-10",
        addressGovernorate: "Taiz",
        addressDistrict: "Al-Qahirah",
        addressStreetHouse: "Gamal Street, Block 4",
        status: "Deceased"
    },
    {
        insuranceNumber: "100789456",
        name: "Saeed Mohammed Omar Al-Kaf",
        employerName: "Public Works Corporation",
        researchType: "معاينة متقاعد",
        deceasedMotherName: "Mariam Salem Ba-Wazir",
        paymentAuthority: "Kuraimi Express Bank",
        governorateBranch: "Hadramout Branch Office",
        linkingNumber: "80034567",
        category: "Living",
        dob: "1952-11-02",
        dod: null,
        addressGovernorate: "Hadramout",
        addressDistrict: "Mukalla",
        addressStreetHouse: "Khor Mukalla Road, House 8",
        status: "Eligible"
    },
    {
        insuranceNumber: "100987654",
        name: "Mariam Abdullah Al-Harazi",
        employerName: "Civil Aviation & Meteorology Authority",
        researchType: "أضافة مستفيد",
        deceasedMotherName: "Khadija Ali Al-Jalali",
        paymentAuthority: "General Post Office",
        governorateBranch: "Sana'a Head Office",
        linkingNumber: "80045678",
        category: "Living",
        dob: "1960-03-15",
        dod: null,
        addressGovernorate: "Sana'a",
        addressDistrict: "Al-Tahrir",
        addressStreetHouse: "Zubairy Street, Building 24",
        status: "Eligible"
    },
    {
        insuranceNumber: "200112233",
        name: "Mansour Yahya Musaid Al-Shameri",
        employerName: "Ministry of Defense (Army)",
        researchType: "تقسيم معاش",
        deceasedMotherName: "Zahra Musaid Al-Shameri",
        paymentAuthority: "CAC Bank (Cooperative & Agricultural Credit)",
        governorateBranch: "Aden Branch Office",
        linkingNumber: "90011223",
        category: "Heirs",
        dob: "1950-09-09",
        dod: "2023-11-22",
        addressGovernorate: "Aden",
        addressDistrict: "Crater",
        addressStreetHouse: "Arwa Street, House 42",
        status: "Deceased"
    },
    {
        insuranceNumber: "100654321",
        name: "Nabil Ghaleb Abdo Al-Qubati",
        employerName: "Customs Authority",
        researchType: "تأكيد أستحقاق",
        deceasedMotherName: "Fatima Abdo Al-Qubati",
        paymentAuthority: "Kuraimi Express Bank",
        governorateBranch: "Taiz Branch Office",
        linkingNumber: "80056789",
        category: "Living",
        dob: "1956-07-30",
        dod: null,
        addressGovernorate: "Taiz",
        addressDistrict: "Al-Mudhaffar",
        addressStreetHouse: "Wadi Al-Qadi, Block 12",
        status: "Eligible"
    },
    {
        insuranceNumber: "200223344",
        name: "Khalid Abdullah Hussein Al-Ahmar",
        employerName: "Ministry of Interior (Police)",
        researchType: "أسقاط معاش",
        deceasedMotherName: "Salma Hussein Al-Ahmar",
        paymentAuthority: "Yemen Bank for Reconstruction & Development",
        governorateBranch: "Sana'a Head Office",
        linkingNumber: "90022334",
        category: "Living",
        dob: "1963-02-18",
        dod: null,
        addressGovernorate: "Sana'a",
        addressDistrict: "Bani Al-Harith",
        addressStreetHouse: "Airport Road, House 7",
        status: "Suspended"
    },
    {
        insuranceNumber: "100112244",
        name: "Arwa Mohammed Ali Al-Wazir",
        employerName: "Ministry of Higher Education",
        researchType: "بحث محافظات",
        deceasedMotherName: "Halima Ali Al-Wazir",
        paymentAuthority: "General Post Office",
        governorateBranch: "Sana'a Head Office",
        linkingNumber: "80067890",
        category: "Living",
        dob: "1957-12-05",
        dod: null,
        addressGovernorate: "Sana'a",
        addressDistrict: "Al-Wahdah",
        addressStreetHouse: "Baghdad Street, House 3",
        status: "Eligible"
    },
    {
        insuranceNumber: "100334455",
        name: "Saleh Salem Mubarak Al-Katheri",
        employerName: "Public Telecommunications Corporation",
        researchType: "ضم حصة",
        deceasedMotherName: "Mariam Mubarak Al-Katheri",
        paymentAuthority: "Kuraimi Express Bank",
        governorateBranch: "Hadramout Branch Office",
        linkingNumber: "80078901",
        category: "Living",
        dob: "1951-01-20",
        dod: null,
        addressGovernorate: "Hadramout",
        addressDistrict: "Say'un",
        addressStreetHouse: "Al-Qasr Street, House 15",
        status: "Eligible"
    },
    {
        insuranceNumber: "100556677",
        name: "Mona Salem Ba-Jubair",
        employerName: "Ministry of Finance",
        researchType: "استبعاد مستفيد",
        deceasedMotherName: "Amina Ba-Jubair",
        paymentAuthority: "National Bank of Yemen",
        governorateBranch: "Aden Branch Office",
        linkingNumber: "80089012",
        category: "Living",
        dob: "1962-10-10",
        dod: null,
        addressGovernorate: "Aden",
        addressDistrict: "Khormaksar",
        addressStreetHouse: "Embassy Road, House 102",
        status: "Eligible"
    },
    {
        insuranceNumber: "100998877",
        name: "Adnan Abdul-Rahman Al-Sabry",
        employerName: "Tax Authority",
        researchType: "معاينة متقاعد",
        deceasedMotherName: "Zainab Al-Sabry",
        paymentAuthority: "CAC Bank (Cooperative & Agricultural Credit)",
        governorateBranch: "Ibb Branch Office",
        linkingNumber: "80090123",
        category: "Living",
        dob: "1955-05-25",
        dod: null,
        addressGovernorate: "Ibb",
        addressDistrict: "Al-Dhihar",
        addressStreetHouse: "Taiz Road, Building 5",
        status: "Pending"
    },
    {
        insuranceNumber: "100887766",
        name: "Jamal Mutahar Al-Qadhi",
        employerName: "Sana'a University",
        researchType: "تأكيد أستحقاق",
        deceasedMotherName: "Khadija Al-Qadhi",
        paymentAuthority: "General Post Office",
        governorateBranch: "Sana'a Head Office",
        linkingNumber: "80099124",
        category: "Living",
        dob: "1953-03-30",
        dod: null,
        addressGovernorate: "Sana'a",
        addressDistrict: "Al-Sabeen",
        addressStreetHouse: "Fifty Street, House 18",
        status: "Eligible"
    },
    {
        insuranceNumber: "200889900",
        name: "Hussein Ali Nasser Al-Yafie",
        employerName: "Ministry of Defense (Navy)",
        researchType: "متقاعد متوفي",
        deceasedMotherName: "Amina Nasser Al-Yafie",
        paymentAuthority: "CAC Bank (Cooperative & Agricultural Credit)",
        governorateBranch: "Aden Branch Office",
        linkingNumber: "90045612",
        category: "Heirs",
        dob: "1948-11-15",
        dod: "2024-02-05",
        addressGovernorate: "Aden",
        addressDistrict: "Tawahi",
        addressStreetHouse: "Steamer Point, House 90",
        status: "Deceased"
    },
    {
        insuranceNumber: "100121212",
        name: "Samira Abdo Saeed Al-Ghazali",
        employerName: "Ministry of Justice",
        researchType: "أضافة مستفيد",
        deceasedMotherName: "Fatima Al-Ghazali",
        paymentAuthority: "Tadhamon Islamic Bank",
        governorateBranch: "Hodeidah Branch Office",
        linkingNumber: "80044556",
        category: "Living",
        dob: "1961-06-12",
        dod: null,
        addressGovernorate: "Hodeidah",
        addressDistrict: "Al-Mina",
        addressStreetHouse: "Sanaa Road, House 19",
        status: "Eligible"
    },
    {
        insuranceNumber: "100131313",
        name: "Rageh Mohammed Saleh Al-Muraisi",
        employerName: "Agricultural Research Corporation",
        researchType: "بحث محافظات",
        deceasedMotherName: "Lulua Al-Muraisi",
        paymentAuthority: "General Post Office",
        governorateBranch: "Ibb Branch Office",
        linkingNumber: "80088990",
        category: "Living",
        dob: "1952-08-01",
        dod: null,
        addressGovernorate: "Ibb",
        addressDistrict: "Al-Mashannah",
        addressStreetHouse: "Old City, House 5",
        status: "Eligible"
    }
];

// Initial Beneficiary Mock Data
let beneficiaries = [
    {
        id: "b1",
        retireeInsuranceNumber: "100234567",
        fullName: "Yasmin Ahmed Ali Al-Awlaqi",
        dob: "2002-12-15",
        divorceWidowhoodDate: "",
        relationship: "Daughter",
        maritalStatus: "Single",
        healthStatus: "Healthy",
        employmentStatus: "Student",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b2",
        retireeInsuranceNumber: "100234567",
        fullName: "Mohammed Ahmed Ali Al-Awlaqi",
        dob: "2005-05-18",
        divorceWidowhoodDate: "",
        relationship: "Son",
        maritalStatus: "Single",
        healthStatus: "Healthy",
        employmentStatus: "Student",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b3",
        retireeInsuranceNumber: "100456123",
        fullName: "Nasser Hassan Naji Al-Suraimi",
        dob: "1960-01-10",
        divorceWidowhoodDate: "",
        relationship: "Husband",
        maritalStatus: "Widow",
        healthStatus: "Healthy",
        employmentStatus: "Retired",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b4",
        retireeInsuranceNumber: "100456123",
        fullName: "Amina Hassan Naji Al-Suraimi",
        dob: "1988-03-24",
        divorceWidowhoodDate: "2021-06-15",
        relationship: "Daughter",
        maritalStatus: "Divorced",
        healthStatus: "Healthy",
        employmentStatus: "Housewife",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b5",
        retireeInsuranceNumber: "200112233",
        fullName: "Salwa Mansour Yahya Al-Shameri",
        dob: "1978-04-10",
        divorceWidowhoodDate: "2023-11-22",
        relationship: "Wife",
        maritalStatus: "Widow",
        healthStatus: "Healthy",
        employmentStatus: "Housewife",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b6",
        retireeInsuranceNumber: "200112233",
        fullName: "Tariq Mansour Yahya Al-Shameri",
        dob: "2010-02-02",
        divorceWidowhoodDate: "",
        relationship: "Son",
        maritalStatus: "Single",
        healthStatus: "Disabled by Medical Decision",
        employmentStatus: "Minor",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b7",
        retireeInsuranceNumber: "200889900",
        fullName: "Ali Hussein Ali Al-Yafie",
        dob: "2009-08-14",
        divorceWidowhoodDate: "",
        relationship: "Son",
        maritalStatus: "Single",
        healthStatus: "Healthy",
        employmentStatus: "Student",
        levelAttachment: "",
        eligibilityStatus: "Eligible"
    },
    {
        id: "b8",
        retireeInsuranceNumber: "200889900",
        fullName: "Suha Hussein Ali Al-Yafie",
        dob: "1995-10-30",
        divorceWidowhoodDate: "2024-02-05",
        relationship: "Daughter",
        maritalStatus: "Widow",
        healthStatus: "Healthy",
        employmentStatus: "Employee",
        levelAttachment: "",
        eligibilityStatus: "Not Eligible" // Employee is not eligible in Yemen pension system if income is higher
    }
];

// In-Memory Temp Beneficiary Data (For add temporary process)
let temporaryBeneficiaries = [];

// Helper functions to interact with mockup database
const DataStore = {
    getRetirees: () => retirees,
    getRetireeByInsuranceNumber: (num) => retirees.find(r => r.insuranceNumber === num),
    getRetireeByLinkingNumber: (num) => retirees.find(r => r.linkingNumber === num),
    addRetiree: (retiree) => {
        retirees.unshift(retiree);
    },
    updateRetiree: (insuranceNumber, updatedData) => {
        const idx = retirees.findIndex(r => r.insuranceNumber === insuranceNumber);
        if (idx !== -1) {
            retirees[idx] = { ...retirees[idx], ...updatedData };
            return true;
        }
        return false;
    },
    deleteRetiree: (insuranceNumber) => {
        const initialLen = retirees.length;
        retirees = retirees.filter(r => r.insuranceNumber !== insuranceNumber);
        beneficiaries = beneficiaries.filter(b => b.retireeInsuranceNumber !== insuranceNumber);
        return retirees.length < initialLen;
    },
    getBeneficiaries: () => beneficiaries,
    getBeneficiariesForRetiree: (num) => beneficiaries.filter(b => b.retireeInsuranceNumber === num),
    addBeneficiary: (beneficiary) => {
        beneficiaries.unshift(beneficiary);
    },
    deleteBeneficiary: (id) => {
        const initialLen = beneficiaries.length;
        beneficiaries = beneficiaries.filter(b => b.id !== id);
        return beneficiaries.length < initialLen;
    },
    getTemporaryBeneficiaries: () => temporaryBeneficiaries,
    addTemporaryBeneficiary: (b) => {
        temporaryBeneficiaries.push(b);
    },
    clearTemporaryBeneficiaries: () => {
        temporaryBeneficiaries = [];
    },
    removeTemporaryBeneficiary: (index) => {
        temporaryBeneficiaries.splice(index, 1);
    },
    commitTemporaryBeneficiaries: (retireeInsNo) => {
        temporaryBeneficiaries.forEach((b, index) => {
            DataStore.addBeneficiary({
                id: 'b_new_' + Date.now() + '_' + index,
                retireeInsuranceNumber: retireeInsNo,
                ...b
            });
        });
        DataStore.clearTemporaryBeneficiaries();
    }
};
