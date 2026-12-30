<template>
  <div class="share-access-page">
    <div class="share-card">
      <!-- Loading State -->
      <div class="state-container" v-if="loading">
        <div class="spinner-border spinner-border-lg"></div>
        <h3 class="mt-4 mb-2 card-title">Opening family tree...</h3>
        <p class="subtitle">Checking your share link.</p>
      </div>

      <!-- Error State -->
      <div class="state-container" v-else-if="error">
        <div class="status-badge badge-danger">
          <i class="icofont-link-broken"></i>
        </div>
        <h3 class="mt-3 mb-2 card-title" style="color: var(--danger);">Link not working</h3>
        <p class="subtitle mb-4">
          {{ errorMessage || "This share link has expired or was turned off." }}
        </p>

        <div class="action-buttons">
          <button class="btn-outline-flat" @click="goToHome">
            All Families
          </button>
          <button class="btn-primary-flat" v-if="targetSurname" @click="goToTree">
            Enter PIN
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
          Opening <strong>{{ familyTitle || targetSurname }}</strong> (view only)...
        </p>
      </div>
    </div>
  </div>
</template>

<script>
import Axios from "axios";
import ProdData from "@/data.js";
import Store from "@/store/index";

export default {
  name: "ShareAccess",
  data() {
    return {
      loading: true,
      error: false,
      errorMessage: "",
      targetSurname: "",
      familyTitle: ""
    };
  },
  methods: {
    goToHome() {
      this.$router.push({ name: "Home" });
    },
    goToTree() {
      if (this.targetSurname) {
        this.$router.push({ name: "Tree", params: { id: this.targetSurname } });
      } else {
        this.goToHome();
      }
    },
    async redeemShareLink() {
      const token = this.$route.params.token;
      if (this.$route.params.surname) {
        this.targetSurname = this.$route.params.surname;
      }
      if (!token) {
        this.loading = false;
        this.error = true;
        this.errorMessage = "No share link code was found.";
        return;
      }

      try {
        const url = `${ProdData.getHostURL()}/share/access/${token}`;
        const res = await Axios.get(url);

        if (res.data && res.data.success && res.data.surname) {
          this.targetSurname = res.data.surname;
          this.familyTitle = res.data.title || res.data.surname;

          if (res.data.view_pin) {
            localStorage.setItem("bl_view_pin_" + res.data.surname, res.data.view_pin);
            try {
              await Axios.post(ProdData.getHostURL() + "/sessions/", {
                surname: res.data.surname,
                pin: res.data.view_pin
              });
            } catch (sessErr) {
              console.warn("Session authentication error with view_pin:", sessErr);
            }
          }

          try {
            const cached = JSON.parse(localStorage.getItem("bl_pin_cache") || "[]");
            if (!cached.includes(res.data.surname)) {
              cached.push(res.data.surname);
              localStorage.setItem("bl_pin_cache", JSON.stringify(cached));
            }
          } catch { /* ignore */ }

          Store.commit("setSession", {
            status: true,
            surname: res.data.surname,
            view_only: true
          });

          setTimeout(() => {
            this.$router.replace({
              name: (this.$route.query && (this.$route.query.play === "true" || this.$route.query.play === "1" || this.$route.query.challenge === "true")) ? "Quiz" : "Tree",
              query: this.$route.query,
              params: { id: res.data.surname }
            });
          }, 400);
        } else {
          this.error = true;
          this.errorMessage = (res.data && res.data.message) || "Could not check this link.";
        }
      } catch (err) {
        console.error("Error accessing share link:", err);
        this.error = true;
        if (err.response && err.response.data && err.response.data.message) {
          this.errorMessage = err.response.data.message;
        } else {
          this.errorMessage = "This share link has expired or was turned off.";
        }
      } finally {
        this.loading = false;
      }
    }
  },
  mounted() {
    this.redeemShareLink();
  }
};
</script>

<style scoped>
.share-access-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--bg);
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
  flex-wrap: wrap;
}

.btn-primary-flat {
  background: var(--primary);
  color: #ffffff;
  border: 1px solid var(--primary);
  padding: 8px 18px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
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
