import Vue from 'vue'
import App from './App.vue'
import router from "../../router";
import axios from "axios";
import device from "vue-device-detector"
import VModal from "vue-js-modal";
import store from '../../store'
import '../../../node_modules/timeline-vuejs/dist/timeline-vuejs.css'
import linkify from "vue-linkify";

Vue.directive("linkified", linkify);
Vue.use(device)
Vue.use(VModal, {
  dynamic: true,
  injectModalsContainer: true
});

// Provide safe no-op for any legacy $confetti calls so components never throw
Vue.prototype.$confetti = {
  start() {},
  stop() {},
  update() {}
};

Vue.config.productionTip = false
axios.defaults.withCredentials = true;

new Vue({
  router,
  store,
  render: h => h(App)
}).$mount('#app')
