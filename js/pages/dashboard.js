/* ==========================================================================
   GASSP ENTERPRISE PORTAL - DASHBOARD CONTROLLER
   Manages KPI numbers, charts creation, recent logs, and Quick Action buttons
   ========================================================================== */

document.addEventListener("gassp:page:dashboard", () => {
    DashboardController.init();
});

const DashboardController = {
    init() {
        this.loadKPIs();
        this.renderCharts();
        this.loadRecentRecords();
        this.loadTimeline();
        this.bindQuickActions();
    },

    loadKPIs() {
        const retireesList = DataStore.getRetirees();
        const beneficiariesList = DataStore.getBeneficiaries();

        // 1. Total Retirees
        const totalRetirees = retireesList.length;
        document.getElementById("kpiTotalRetirees").innerText = totalRetirees;

        // 2. Total Beneficiaries
        const totalBeneficiaries = beneficiariesList.length;
        document.getElementById("kpiTotalBeneficiaries").innerText = totalBeneficiaries;

        // 3. Eligibility Confirmations
        const eligConfirmations = retireesList.filter(r => r.researchType === "تأكيد أستحقاق").length;
        document.getElementById("kpiConfirmations").innerText = eligConfirmations;

        // 4. Pension Terminations
        const pensionTerminations = retireesList.filter(r => r.researchType === "أسقاط معاش").length;
        document.getElementById("kpiTerminations").innerText = pensionTerminations;
    },

    renderCharts() {
        const retireesList = DataStore.getRetirees();

        // Calculate Status Distributions
        const statuses = { Eligible: 0, Deceased: 0, Suspended: 0, Pending: 0 };
        retireesList.forEach(r => {
            if (statuses[r.status] !== undefined) {
                statuses[r.status]++;
            } else {
                statuses.Pending++;
            }
        });

        // Update status chart circular percentages (SVG values)
        const total = retireesList.length || 1;
        const eligiblePercent = Math.round((statuses.Eligible / total) * 100);
        const deceasedPercent = Math.round((statuses.Deceased / total) * 100);
        const suspendedPercent = Math.round((statuses.Suspended / total) * 100);
        const pendingPercent = Math.round((statuses.Pending / total) * 100);

        const statusDoughnut = document.getElementById("statusDoughnutChart");
        if (statusDoughnut) {
            // Render beautiful SVG circle layout inside statusDoughnut
            // Stroke dasharray calculations
            const r = 50;
            const circ = 2 * Math.PI * r; // 314.159
            
            const eStroke = (statuses.Eligible / total) * circ;
            const dStroke = (statuses.Deceased / total) * circ;
            const sStroke = (statuses.Suspended / total) * circ;
            const pStroke = (statuses.Pending / total) * circ;

            statusDoughnut.innerHTML = `
                <svg viewBox="0 0 160 160" width="100%" height="100%">
                    <!-- Eligible Circle -->
                    <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--color-primary)" stroke-width="18" 
                        stroke-dasharray="${eStroke} ${circ - eStroke}" stroke-dashoffset="0" />
                    <!-- Deceased Circle -->
                    <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--color-neutral-dark)" stroke-width="18" 
                        stroke-dasharray="${dStroke} ${circ - dStroke}" stroke-dashoffset="-${eStroke}" />
                    <!-- Suspended Circle -->
                    <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--color-accent-red)" stroke-width="18" 
                        stroke-dasharray="${sStroke} ${circ - sStroke}" stroke-dashoffset="-${eStroke + dStroke}" />
                    <!-- Pending Circle -->
                    <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--color-secondary)" stroke-width="18" 
                        stroke-dasharray="${pStroke} ${circ - pStroke}" stroke-dashoffset="-${eStroke + dStroke + sStroke}" />
                    
                    <circle cx="80" cy="80" r="38" fill="var(--color-neutral-surface)" />
                    <text x="80" y="85" font-family="var(--font-header)" font-weight="700" font-size="14" fill="var(--color-neutral-dark)" text-anchor="middle">GASSP</text>
                    <text x="80" y="98" font-family="var(--font-body)" font-weight="400" font-size="8" fill="var(--color-neutral-light)" text-anchor="middle">SYSTEMS</text>
                </svg>
            `;

            // Write legend labels with numbers
            document.getElementById("legendEligibleVal").innerHTML = `${statuses.Eligible} (${eligiblePercent}%)`;
            document.getElementById("legendDeceasedVal").innerHTML = `${statuses.Deceased} (${deceasedPercent}%)`;
            document.getElementById("legendSuspendedVal").innerHTML = `${statuses.Suspended} (${suspendedPercent}%)`;
            document.getElementById("legendPendingVal").innerHTML = `${statuses.Pending} (${pendingPercent}%)`;
        }

        // Monthly Payments Sparklines or Analytics Trend Chart (SVG)
        const trendsChart = document.getElementById("monthlyTrendChart");
        if (trendsChart) {
            // Render a simulated multi-bar/line SVG analytics chart for monthly pension expenses
            trendsChart.innerHTML = `
                <svg viewBox="0 0 500 200" width="100%" height="100%">
                    <!-- Grid Lines -->
                    <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(0,0,0,0.05)" stroke-width="1" />
                    <line x1="40" y1="60" x2="480" y2="60" stroke="rgba(0,0,0,0.05)" stroke-width="1" />
                    <line x1="40" y1="100" x2="480" y2="100" stroke="rgba(0,0,0,0.05)" stroke-width="1" />
                    <line x1="40" y1="140" x2="480" y2="140" stroke="rgba(0,0,0,0.05)" stroke-width="1" />
                    <line x1="40" y1="180" x2="480" y2="180" stroke="rgba(0,0,0,0.1)" stroke-width="2" />

                    <!-- Y-Axis Labels -->
                    <text x="30" y="25" font-size="9" fill="var(--color-neutral-light)" text-anchor="end">25M YER</text>
                    <text x="30" y="65" font-size="9" fill="var(--color-neutral-light)" text-anchor="end">15M YER</text>
                    <text x="30" y="105" font-size="9" fill="var(--color-neutral-light)" text-anchor="end">10M YER</text>
                    <text x="30" y="145" font-size="9" fill="var(--color-neutral-light)" text-anchor="end">5M YER</text>
                    <text x="30" y="185" font-size="9" fill="var(--color-neutral-light)" text-anchor="end">0</text>

                    <!-- X-Axis Labels -->
                    <text x="80" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">Jan</text>
                    <text x="150" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">Feb</text>
                    <text x="220" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">Mar</text>
                    <text x="290" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">Apr</text>
                    <text x="360" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">May</text>
                    <text x="430" y="195" font-size="9" fill="var(--color-neutral-light)" text-anchor="middle">Jun</text>

                    <!-- Bar Chart for Civilian Allocations -->
                    <rect x="70" y="80" width="10" height="100" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />
                    <rect x="140" y="70" width="10" height="110" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />
                    <rect x="210" y="55" width="10" height="125" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />
                    <rect x="280" y="50" width="10" height="130" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />
                    <rect x="350" y="45" width="10" height="135" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />
                    <rect x="420" y="30" width="10" height="150" fill="var(--color-primary-rgb)" opacity="0.3" rx="2" />

                    <!-- Bar Chart for Military Allocations -->
                    <rect x="82" y="110" width="10" height="70" fill="var(--color-secondary)" opacity="0.7" rx="2" />
                    <rect x="152" y="105" width="10" height="75" fill="var(--color-secondary)" opacity="0.7" rx="2" />
                    <rect x="222" y="95" width="10" height="85" fill="var(--color-secondary)" opacity="0.7" rx="2" />
                    <rect x="292" y="90" width="10" height="90" fill="var(--color-secondary)" opacity="0.7" rx="2" />
                    <rect x="362" y="85" width="10" height="95" fill="var(--color-secondary)" opacity="0.7" rx="2" />
                    <rect x="432" y="75" width="10" height="105" fill="var(--color-secondary)" opacity="0.7" rx="2" />

                    <!-- Area/Line Chart for Total Trend -->
                    <path d="M 80,95 L 150,87.5 L 220,75 L 290,70 L 360,65 L 430,52.5" fill="none" stroke="var(--color-primary)" stroke-width="3" stroke-linecap="round" />
                    <circle cx="80" cy="95" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                    <circle cx="150" cy="87.5" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                    <circle cx="220" cy="75" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                    <circle cx="290" cy="70" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                    <circle cx="360" cy="65" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                    <circle cx="430" cy="52.5" r="4" fill="var(--color-primary)" stroke="#fff" stroke-width="2" />
                </svg>
            `;
        }
    },

    loadRecentRecords() {
        const recentTable = document.getElementById("dashboardRecentTable");
        if (!recentTable) return;

        const retireesList = DataStore.getRetirees().slice(0, 5);
        let html = "";

        if (retireesList.length === 0) {
            html = `<tr><td colspan="5" class="text-center">${t("no-recent-records")}</td></tr>`;
        } else {
            retireesList.forEach(r => {
                const badgeClass = r.status === "Eligible" ? "badge-eligible" :
                                    r.status === "Deceased" ? "badge-neutral" :
                                    r.status === "Suspended" ? "badge-not-eligible" : "badge-pending";

                html += `
                    <tr>
                        <td>
                            <div style="font-weight: 600; color: var(--color-neutral-dark);">${r.name}</div>
                            <div style="font-size: 0.75rem; color: var(--color-neutral-light);">${r.insuranceNumber}</div>
                        </td>
                        <td>${r.employerName}</td>
                        <td>${r.governorateBranch}</td>
                        <td><span class="badge ${badgeClass}">${t(r.status)}</span></td>
                        <td>
                            <button class="btn btn-outline btn-sm" onclick="App.navigateTo('beneficiaries'); setTimeout(() => { BeneficiariesController.selectRetireeByInsNo('${r.insuranceNumber}'); }, 100);">
                                <i class="fas fa-user-friends"></i> ${t("action-link")}
                            </button>
                        </td>
                    </tr>
                `;
            });
        }
        recentTable.innerHTML = html;
    },

    loadTimeline() {
        const timeline = document.getElementById("dashboardTimeline");
        if (!timeline) return;

        const events = [
            {
                time: "10 minutes ago",
                title: "Field Social Research Completed",
                desc: "Governorate investigation submitted for Ahmed Ali Salem Al-Awlaqi"
            },
            {
                time: "1 hour ago",
                title: "Beneficiary Added Temporarily",
                desc: "Daughter Salwa Ahmed Ali linked to Pension ID: 100234567"
            },
            {
                time: "Yesterday, 03:30 PM",
                title: "Pension Division Approved",
                desc: "Pension divided among heirs of deceased retiree Mansour Yahya Musaid"
            },
            {
                time: "2 days ago",
                title: "Governorate Branch Synced",
                desc: "Aden branch office synced 144 recent retirees records successfully"
            }
        ];

        let html = "";
        events.forEach(ev => {
            html += `
                <div class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-time">${ev.time}</div>
                    <div class="timeline-content">${ev.title}</div>
                    <div class="timeline-desc">${ev.desc}</div>
                </div>
            `;
        });

        timeline.innerHTML = html;
    },

    bindQuickActions() {
        const quickNavButtons = document.querySelectorAll("[data-quick-nav]");
        quickNavButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const target = btn.getAttribute("data-quick-nav");
                App.navigateTo(target);
            });
        });
    }
};
