<template>
  <div class="bloodline-app">
    <section v-if="errored">
      <p class="error-msg">{{ errored }}</p>
    </section>
    <section v-else>
      <!-- Top Bar -->
      <header class="topbar">
        <div class="topbar-inner">
          <div class="nav-brand">
            <img src="@/assets/logo.png" alt="Bloodline Logo" class="brand-icon-img" />
            <span class="brand-name">Bloodline</span>
          </div>
          <button class="btn-create-nav" @click="addFamilyBtn">
            <i class="icofont-plus"></i>
            <span>Create Family</span>
          </button>
        </div>
      </header>

      <!-- Hero Section -->
      <section class="hero-section">
        <div class="hero-content">
          <h1 class="hero-title">Find or Create Your Family Tree</h1>
          <p class="hero-subtitle">
            Search for an existing family below, or start a new tree for free.
          </p>

          <!-- Search Bar -->
          <div class="hero-search-wrap">
            <form class="hero-search-form" @submit.prevent="handleSearch">
              <i class="icofont-search-1 search-icon"></i>
              <input
                v-model="searchQuery"
                type="text"
                class="hero-search-input"
                :placeholder="searchPlaceholder"
              />
              <button
                v-if="searchQuery"
                type="button"
                class="search-clear-btn"
                @click="searchQuery = ''"
              >
                Clear
              </button>
            </form>
          </div>
        </div>
      </section>

      <!-- Families Section -->
      <main class="families-section">
        <div class="families-container">
          <TabBar style="margin-bottom: 24px;" />

          <div v-if="!$route.hash">
            <AllFamilies :search-override="searchQuery" @total-families-loaded="setTotalFamilies" />
          </div>
          <div v-else-if="$route.hash === '#demo'">
            <DemoFamilies />
          </div>
          <div v-else-if="$route.hash === '#super'">
            <SuperFamilies />
          </div>
        </div>
      </main>

      <!-- CTA Section -->
      <section class="cta-section">
        <div class="cta-card">
          <h2 class="cta-title">Start Your Family Tree</h2>
          <p class="cta-desc">
            Add family members, save birthdays, and share a link with relatives. It is free and takes a minute.
          </p>
          <button class="btn-cta-main" @click="addFamilyBtn">
            Create Family Tree
          </button>
        </div>
      </section>

      <!-- Footer -->
      <footer class="site-footer">
        <div class="footer-inner">
          <span class="footer-brand-name">Bloodline</span>
          <div class="footer-links">
            <a href="mailto:hello@bloodline.app">Help</a>
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
          </div>
          <p class="footer-copy">© 2025 Bloodline</p>
        </div>
      </footer>

      <!-- Modals -->
      <DualPage
        :reference="0"
        v-if="showModal"
        v-on:closed="showModal = false"
      />
      <DualPage
        :payload="authPayload"
        :reference="5"
        v-if="showAuthBox"
        v-on:closed="showAuthBox = false"
      />
      <DualPage
        :payload="{}"
        :reference="6"
        v-if="helper.show"
        v-on:closed="helper.show = false"
      />

      <!-- Mobile Help Button -->
      <button
        class="help-fab"
        v-if="$device.mobile"
        @click="helperFunc"
        aria-label="Help"
      >
        ?
      </button>
    </section>
  </div>
</template>

<script>
import DualPage from "@/modals/DualPage";
import TabBar from "./components/TabBar";
import SuperFamilies from "./layout/Super";
import DemoFamilies from "./layout/Demo";
import AllFamilies from "./layout/All";

export default {
  data() {
    return {
      errored: false,
      showModal: false,
      curFamily: "",
      showAuthBox: false,
      authPayload: {},
      helper: { show: false },
      notificationsIcon: false,
      searchQuery: "",
      totalFamiliesCount: 0,
    };
  },
  computed: {
    searchPlaceholder() {
      if (this.totalFamiliesCount > 0) {
        return `Search ${this.totalFamiliesCount.toLocaleString()} families...`;
      }
      return "Search by family name...";
    },
  },
  components: {
    DualPage,
    TabBar,
    SuperFamilies,
    DemoFamilies,
    AllFamilies,
  },
  methods: {
    setTotalFamilies(count) {
      this.totalFamiliesCount = count;
    },
    handleSearch() {
      // Search runs reactively via prop
    },
    showAuth(surname, title, isCeleb, family_id, contact) {
      if (isCeleb) {
        location.href = `/app/${surname}`;
        return;
      }

      try {
        const validated = JSON.parse(localStorage.getItem("bl_pin_cache") || "[]");
        if (validated.includes(surname)) {
          location.href = `/app/${surname}`;
          return;
        }
      } catch {
        // ignore
      }

      this.authPayload = { surname, title, isCeleb, family_id, contact };
      this.showAuthBox = true;
    },
    addFamilyBtn() {
      if (navigator.cookieEnabled) {
        this.showModal = true;
      } else {
        alert("Please turn on cookies in your browser to create a family.");
      }
    },
    helperFunc() {
      try {
        print.postMessage("teddy");
      } catch (e) {
        this.helper.show = true;
      }
    },
    showNotifications() {
      try {
        print.postMessage("notifications");
      } catch (error) {
        // silent
      }
    },
  },
  mounted() {
    try {
      localStorage.removeItem("bl_validated_families");
    } catch {
      // ignore
    }
    try {
      print.postMessage("show Notifications");
      this.notificationsIcon = true;
    } catch (error) {
      // silent
    }
  },
};
</script>

<style scoped>
.bloodline-app {
  background: var(--bg);
  min-height: 100vh;
  color: var(--text);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.topbar-inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-icon-img {
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.brand-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}

.btn-create-nav {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--primary);
  border: 1px solid var(--primary);
  border-radius: 8px;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-create-nav:hover {
  background: var(--primary-hover);
}

/* Hero */
.hero-section {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 48px 24px 40px;
}

.hero-content {
  max-width: 620px;
  margin: 0 auto;
  text-align: center;
}

.hero-title {
  font-size: clamp(28px, 5vw, 40px);
  font-weight: 700;
  line-height: 1.2;
  color: var(--text);
  margin: 0 0 12px;
}

.hero-subtitle {
  font-size: 16px;
  color: var(--text-muted);
  margin: 0 0 24px;
}

.hero-search-wrap {
  max-width: 480px;
  margin: 0 auto;
}

.hero-search-form {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  padding: 10px 14px;
  transition: border-color 0.15s ease;
}

.hero-search-form:focus-within {
  border-color: var(--primary);
}

.search-icon {
  color: var(--text-subtle);
  font-size: 16px;
}

.hero-search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text);
  font-size: 15px;
  margin: 0;
}

.hero-search-input::placeholder {
  color: var(--text-subtle);
}

.search-clear-btn {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  color: var(--text-muted);
  cursor: pointer;
}

.search-clear-btn:hover {
  color: var(--text);
}

/* Families List */
.families-section {
  background: var(--bg);
  min-height: 360px;
  padding: 0 0 48px;
}

.families-container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 24px;
}

/* CTA */
.cta-section {
  padding: 40px 24px 56px;
  background: var(--bg);
  display: flex;
  justify-content: center;
}

.cta-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 36px 28px;
  max-width: 640px;
  width: 100%;
  text-align: center;
}

.cta-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 8px;
}

.cta-desc {
  font-size: 15px;
  color: var(--text-muted);
  margin: 0 0 20px;
}

.btn-cta-main {
  padding: 10px 22px;
  background: var(--primary);
  border: 1px solid var(--primary);
  border-radius: 8px;
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-cta-main:hover {
  background: var(--primary-hover);
}

/* Footer */
.site-footer {
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding: 20px 24px;
}

.footer-inner {
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.footer-brand-name {
  font-weight: 700;
  font-size: 15px;
  color: var(--text);
}

.footer-links {
  display: flex;
  gap: 20px;
}

.footer-links a {
  color: var(--text-subtle);
  text-decoration: none;
  font-size: 13px;
}

.footer-links a:hover {
  color: var(--primary);
}

.footer-copy {
  color: var(--text-subtle);
  font-size: 12px;
  margin: 0;
}

/* Mobile Help FAB */
.help-fab {
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--primary);
  color: #ffffff;
  border: none;
  font-size: 20px;
  font-weight: 700;
  cursor: pointer;
  z-index: 999;
}

.error-msg {
  color: var(--danger);
  text-align: center;
  padding: 40px;
}

@media (max-width: 640px) {
  .topbar-inner {
    padding: 12px 16px;
  }
  .btn-create-nav {
    font-size: 13px;
    padding: 8px 12px;
  }
  .families-container {
    padding: 0 16px;
  }
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
