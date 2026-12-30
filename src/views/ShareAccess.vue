<template>
  <div class="share-access-page">
    <div class="share-card">
      <!-- Loading State -->
      <div class="state-container" v-if="loading">
        <div class="spinner-border spinner-border-lg"></div>
        <h3 class="mt-4 mb-2 card-title">Opening shared view...</h3>
        <p class="subtitle">Checking your view-only link.</p>
      </div>

      <!-- Error State -->
      <div class="state-container" v-else-if="error">
        <div class="status-badge badge-danger">
          <i class="icofont-link-broken"></i>
        </div>
        <h3 class="mt-3 mb-2 card-title" style="color: var(--danger);">Link not working</h3>
        <p class="subtitle mb-4">
          {{ errorMessage || "This share link is invalid, expired, or was turned off." }}
        </p>

        <div class="action-buttons">
          <button class="btn-outline-flat" @click="goToHome">
            All Families
          </button>
        </div>
      </div>

      <!-- Success State -->
      <div class="state-container" v-else>
        <div class="status-badge badge-primary">
          <i class="icofont-check"></i>
        </div>
        <h3 class="mt-3 mb-2 card-title">Ready</h3>
        <p class="subtitle">
          Opening <strong>{{ label || familyTitle || targetSurname }}</strong> (view only)...
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import { redeemShareToken } from "@/util/share";
import Store from "@/store/index";

export default {
  name: "ShareAccess",
  data() {
    return {
      loading: true,
      error: false,
      errorMessage: "",
      targetSurname: "",
      familyTitle: "",
      label: "",
    };
  },
  methods: {
    goToHome() {
      this.$router.push({ name: "Home" });
    },
    async redeem() {
      const token = this.$route.params.token;
      if (!token) {
        this.loading = false;
        this.error = true;
        this.errorMessage = "No share link code was found.";
        return;
      }

      try {
        const res = await redeemShareToken(token);

        if (res && res.success && res.surname && res.target && res.target.path) {
          this.targetSurname = res.surname;
          this.familyTitle = res.title || res.surname;
          this.label = res.label || "";

          Store.commit("setSession", {
            status: true,
            surname: res.surname,
            view_only: true,
          });

          // Cache surname so home directory knows this user has a valid session
          try {
            const cached = JSON.parse(localStorage.getItem("bl_pin_cache") || "[]");
            if (!cached.includes(res.surname)) {
              cached.push(res.surname);
              localStorage.setItem("bl_pin_cache", JSON.stringify(cached));
            }
          } catch { /* ignore */ }

          // Redirect immediately to the exact shared page/feature
          this.$router.replace(res.target.path).catch(() => {});
        } else {
          this.error = true;
          this.errorMessage = (res && res.message) || "Could not open this share link.";
        }
      } catch (err) {
        this.error = true;
        if (err.response && err.response.data && err.response.data.message) {
          this.errorMessage = err.response.data.message;
        } else {
          this.errorMessage = "This share link is invalid, expired, or was turned off.";
        }
      } finally {
        this.loading = false;
      }
    },
  },
  mounted() {
    this.redeem();
  },
};
</script>

<style scoped>
.share-access-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--bg-gradient, var(--bg));
  color: var(--text);
}

.share-card {
  width: 100%;
  max-width: 420px;
  padding: 40px 28px;
  border-radius: 12px;
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
}

.card-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
}

.subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0;
}

.status-badge {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  margin: 0 auto;
}

.badge-danger {
  background: var(--danger-soft);
  color: var(--danger);
  border: 1px solid var(--danger-border);
}

.badge-primary {
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid var(--primary-border);
}

.action-buttons {
  display: flex;
  justify-content: center;
  gap: 10px;
}

.btn-outline-flat {
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border-strong);
  padding: 8px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}
</style>
