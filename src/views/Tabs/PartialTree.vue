<template>
  <div class="partial-page">
    <div class="card-panel mt-3 p-4">
      <h3 class="page-title mb-3 text-center">Small Tree</h3>
      <div class="row align-items-center justify-content-center">
        <div class="col-12 col-md-4 mb-3 mb-md-0">
          <vSelect
            :options="names"
            placeholder="Pick a person..."
            v-model="p1"
            class="dark-vselect"
          ></vSelect>
        </div>
        <div class="col-12 col-md-auto text-center">
          <button class="btn-primary-flat" @click="submit" :disabled="!p1">
            Show Branch
          </button>
        </div>
      </div>
    </div>

    <div class="text-center mt-4">
      <div v-if="!selected" class="card-panel p-4 mx-auto" style="max-width: 520px;">
        <i class="icofont-site-map empty-icon"></i>
        <h4 class="mt-3 mb-2 empty-heading">View one branch</h4>
        <p class="empty-desc mb-0">Pick a person above to show only their part of the family tree.</p>
      </div>
      <div v-else style="width: 100%; overflow: auto" class="card-panel p-4">
        <TreeChart :json="tree" :images="images" style="padding-top: 32px" />
      </div>
    </div>
  </div>
</template>

<script>
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import Store from "@/store/index";
import Algos from "@/algos/analytics/relation-finder";
import TreeChart from "@/components/TreeChart";

export default {
  data() {
    return {
      p1: null,
      tree: {},
      selected: false,
    };
  },
  components: {
    TreeChart,
    vSelect,
  },
  computed: {
    names: {
      get() {
        return Store.getters.getAllMembers;
      },
    },
    images: {
      get() {
        return Store.getters.images;
      },
    },
  },
  methods: {
    submit() {
      this.selected = true;
      this.tree = Algos.getSubTree(Store.getters.getTreeData, this.p1.value);
    },
  },
};
</script>

<style scoped>
.partial-page {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 16px;
}
.card-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text);
}
.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text);
}
.empty-icon {
  font-size: 40px;
  color: var(--primary);
}
.empty-heading {
  font-weight: 700;
  color: var(--text);
}
.empty-desc {
  color: var(--text-muted);
  font-size: 14px;
}
.btn-primary-flat {
  background: var(--primary);
  border: 1px solid var(--primary);
  color: #ffffff;
  padding: 8px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary-flat:hover:not(:disabled) {
  background: var(--primary-hover);
}
.btn-primary-flat:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
