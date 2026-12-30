<template>
  <div class="tabbar-wrap">
    <nav class="tabs-bar">
      <router-link to="" class="tab-item" exact-active-class="tab-active">
        All
      </router-link>
      <router-link to="#demo" class="tab-item" :class="{ 'tab-active': $route.hash === '#demo' }">
        Examples
      </router-link>
      <router-link to="#super" class="tab-item" :class="{ 'tab-active': $route.hash === '#super' }">
        Featured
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
  padding: 8px 18px;
  border-radius: 6px;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
  user-select: none;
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
</style>
