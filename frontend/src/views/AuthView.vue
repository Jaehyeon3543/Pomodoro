<script setup>
import { ref } from 'vue';
import BrandMark from '../components/BrandMark.vue';
import AppButton from '../components/AppButton.vue';
const props = defineProps({ busy: Boolean, error: String, notice: String });
const emit = defineEmits(['submit', 'clear']);
const signup = ref(false), username = ref(''), password = ref(''), passwordConfirm = ref('');
const localError = ref('');
function toggle() { signup.value = !signup.value; password.value = ''; passwordConfirm.value = ''; localError.value = ''; emit('clear'); }
function submit() {
  localError.value = '';
  if (!/^[a-zA-Z0-9_]{4,20}$/.test(username.value)) { localError.value = '아이디는 영문, 숫자, 밑줄 4~20자로 입력해 주세요.'; return; }
  if ([...password.value].length < 15 || [...password.value].length > 128) { localError.value = '비밀번호는 15~128자로 입력해 주세요.'; return; }
  if (signup.value && password.value !== passwordConfirm.value) { localError.value = '비밀번호 확인이 일치하지 않습니다.'; return; }
  emit('submit', { signup: signup.value, username: username.value, password: password.value, passwordConfirm: passwordConfirm.value }, () => {
    password.value = ''; passwordConfirm.value = ''; signup.value = false;
  });
}
</script>
<template>
  <main class="auth-shell"><section class="panel auth-panel">
    <BrandMark /><h1>{{ signup ? '이음 시작하기' : '다시 만나서 반가워요' }}</h1>
    <p class="muted">{{ signup ? '나만의 학습 공간을 만들어 보세요.' : '지난 학습에 이어, 나만의 속도로 시작해요.' }}</p>
    <form class="form-stack" :aria-busy="props.busy" @submit.prevent="submit" novalidate>
      <label>사용자 아이디<input v-model="username" name="username" autocomplete="username" :disabled="busy" placeholder="아이디를 입력해 주세요" required /><small v-if="signup">영문, 숫자, 밑줄 4~20자</small></label>
      <label>비밀번호<input v-model="password" name="password" type="password" :autocomplete="signup ? 'new-password' : 'current-password'" :disabled="busy" placeholder="비밀번호를 입력해 주세요" required /><small v-if="signup">15~128자 · 공백도 비밀번호에 포함됩니다.</small></label>
      <label v-if="signup">비밀번호 확인<input v-model="passwordConfirm" name="confirm" type="password" autocomplete="new-password" :disabled="busy" placeholder="비밀번호를 한 번 더 입력해 주세요" required /></label>
      <p v-if="localError || error" class="alert" role="alert">{{ localError || error }}</p>
      <p v-if="notice" class="notice" role="status">{{ notice }}</p>
      <AppButton type="submit" :disabled="busy" class="wide">{{ busy ? '처리 중…' : signup ? '회원가입' : '로그인' }}</AppButton>
    </form>
    <p class="auth-switch muted">{{ signup ? '이미 아이디가 있나요?' : '이음이 처음인가요?' }} <button class="text-button" :disabled="busy" @click="toggle">{{ signup ? '로그인' : '회원가입' }}</button></p>
    <p class="auth-caption">나의 속도로 이어가는 학습</p>
  </section></main>
</template>
