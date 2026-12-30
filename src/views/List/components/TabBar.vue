<template>
  <div class="tabbar-wrap">
    <nav class="tabs-bar">
      <router-link to="" class="tab-item" exact-active-class="tab-active">
        <i class="icofont-users-alt-2"></i>
        <span>All</span>
      </router-link>
      <router-link to="#demo" class="tab-item" :class="{ 'tab-active': $route.hash === '#demo' }">
        <i class="icofont-light-bulb"></i>
        <span>Examples</span>
      </router-link>
      <router-link to="#super" class="tab-item" :class="{ 'tab-active': $route.hash === '#super' }">
        <i class="icofont-star"></i>
        <span>Featured</span>
      </router-link>
    </nav>
  </div>
</template>

<script>
export default {
  name: "TabBar",
};
</script>

<style scoped>
.tabbar-wrap {
  display: flex;
  justify-content: center;
  padding: 24px 0 0;
}

.tabs-bar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 4px;
}

.tab-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 18px;
  border-radius: 7px;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
  user-select: none;
}

.tab-item i {
  font-size: 15px;
}

.tab-item:hover {
  color: var(--text);
  background: var(--surface-2);
  text-decoration: none;
}

.tab-active {
  background: var(--primary);
  color: #ffffff !important;
  text-decoration: none !important;
}

.tab-active i {
  color: #ffffff !important;
}
</style>
