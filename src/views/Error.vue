<template>
  <div class="error-page">
    <div class="error-card">
      <div class="error-icon">!</div>
      <h2 class="error-title">{{ msg || "Page not found" }}</h2>
      <p class="error-sub">We could not open this page. Go back and try again.</p>
      <router-link :to="{ name: 'Home' }" class="btn-home">
        Back to Home
      </router-link>
    </div>
  </div>
</template>

<script>
export default {
  props: ["msg"],
  methods: {
    test() {
      this.$router.replace("/abcd");
    },
  },
};
</script>

<style scoped>
.error-page {
  min-height: 80vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg);
}

.error-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 40px 28px;
  max-width: 420px;
  width: 100%;
  text-align: center;
}

.error-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 24px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
}

.error-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 8px;
}

.error-sub {
  font-size: 14px;
  color: var(--text-muted);
  margin: 0 0 24px;
}

.btn-home {
  display: inline-block;
  padding: 9px 20px;
  background: var(--primary);
  color: #ffffff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.btn-home:hover {
  background: var(--primary-hover);
  color: #ffffff;
}
</style>
