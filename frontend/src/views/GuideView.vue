<script setup>
import { RouterLink } from 'vue-router';
import AppIcon from '../components/AppIcon.vue';

const questions = [
  { title: '시간이 끝났는데 완료 횟수가 늘지 않아요.', answer: '타이머 종료만으로 자동 완료되지는 않습니다. 설정한 집중 시간이 끝난 뒤 30분이 되기 전에 집중 완료를 눌러 주세요. 학습 기록에서 완료 상태인지 확인할 수 있습니다.' },
  { title: '알림이 들리지 않아요.', answer: '개인설정의 알람 ON/OFF와 음량, 기기의 음소거 상태와 브라우저 권한을 확인하세요. 현재 HTTP 환경에서는 브라우저 알림이 제한될 수 있고, 백그라운드에서는 알림이 늦어질 수 있습니다. 화면의 마감 시각도 직접 확인해 주세요.' },
  { title: '새 집중을 시작할 수 없어요.', answer: '활성 목표를 선택했는지, 이미 집중이나 휴식이 진행 중인지 확인하세요. 다른 기기에서 시작한 타이머도 포함됩니다. 휴식 중이라면 휴식을 종료하거나, 휴식이 끝난 뒤 다음 집중 시작을 선택하세요.' },
  { title: '메모를 수정할 수 없어요.', answer: '목표별 가장 최근 완료 세션의 메모만 변경할 수 있습니다. 보관한 목표의 메모는 읽기 전용이므로 먼저 목표를 재활성화하세요.' },
  { title: '다시 로그인하라고 나와요.', answer: '7일 동안 사용하지 않거나 로그인 후 14일이 지나면 다시 로그인해야 합니다. 쿠키가 지워진 경우도 같습니다. 같은 계정으로 로그인하면 저장된 목표와 기록을 다시 볼 수 있습니다.' },
];
</script>

<template>
  <div class="page-heading">
    <p class="eyebrow"><AppIcon name="book" :size="18" /> 처음 시작하는 이음을 위한 안내</p>
    <h1>사용 가이드</h1>
    <p class="muted">처음 오셨나요? 내 속도로 학습을 이어가세요.</p>
  </div>
  <div class="guide-page">
    <section class="panel guide-intro" aria-labelledby="guide-intro-title">
      <h2 id="guide-intro-title">작은 집중부터 시작해 보세요</h2>
      <p>이음은 집중한 기록과 다음에 할 일을 남겨, 잠시 쉬었다가도 다시 시작할 수 있도록 돕는 학습 서비스입니다.</p>
      <ol class="guide-flow" aria-label="학습 순서"><li>목표 만들기</li><li>집중하기</li><li>메모 남기기</li><li>휴식하기</li><li>다시 이어가기</li></ol>
    </section>

    <ol class="guide-steps" aria-label="처음 사용하는 순서">
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">01</span><div>
        <h2>학습 목표를 만들어 보세요</h2>
        <p>대시보드의 <strong>추가</strong> 버튼을 눌러 공부할 내용을 입력하세요.</p>
        <p class="guide-example">예: 자료구조 복습, 영어 단어 외우기</p>
        <p>목표를 선택하면 그 목표에 집중 기록과 메모가 쌓입니다.</p>
      </div></li>
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">02</span><div>
        <h2>나에게 맞는 시간을 선택하세요</h2>
        <p>오른쪽 위 <strong>사용자 이름 → 개인설정</strong>에서 시간을 바꿀 수 있습니다.</p>
        <ul><li>집중: <strong>15·25·40·50분</strong> 빠른 선택 또는 1~180분 직접 입력</li><li>휴식: 기본 <strong>5분</strong>, 1~60분으로 변경</li><li>알람: 켜기·끄기와 음량 조절</li></ul>
        <p>처음에는 기본 <strong>25분 집중·5분 휴식</strong>으로 시작해 보세요. 설정 저장을 눌러야 반영되며, 시간 변경은 다음 타이머부터 적용됩니다.</p>
      </div></li>
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">03</span><div>
        <h2>목표를 선택하고 집중을 시작하세요</h2>
        <p><strong>집중 시작</strong>을 누르면 타이머가 돌아갑니다. 다른 메뉴로 이동하거나 새로고침해도 진행 중인 타이머를 다시 확인할 수 있습니다.</p>
        <p>한 번에 하나의 집중만 진행할 수 있으며, 일시정지는 제공하지 않습니다. 브라우저를 닫아도 시간은 계속 흐릅니다.</p>
      </div></li>
      <li class="panel guide-step guide-completion"><span class="guide-number" aria-hidden="true">04</span><div>
        <h2>시간이 끝나면 ‘집중 완료’를 눌러 주세요</h2>
        <p><strong>타이머가 끝나도 자동으로 완료 기록이 저장되지는 않습니다.</strong></p>
        <p>집중 시간이 지난 뒤 <strong>30분이 되기 전에 집중 완료</strong>를 눌러 주세요. 화면에 표시되는 마감 시각을 확인하면 됩니다.</p>
        <p class="guide-example">예: 25분 집중을 오전 10시에 시작했다면, 10시 25분부터 10시 55분이 되기 전까지 완료할 수 있습니다.</p>
        <p>취소하거나 마감이 지나 만료된 집중은 완료 횟수에 포함되지 않습니다.</p>
      </div></li>
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">05</span><div>
        <h2>다음에 할 일을 한 줄 남기세요</h2>
        <p>완료 후 다음 학습에서 바로 시작할 일을 적어 보세요.</p>
        <blockquote class="guide-example">다음에는 이진 탐색 트리 삭제 연산 구현하기</blockquote>
        <p>메모가 필요 없다면 <strong>메모 없이 넘어가기</strong>를 누르세요. 메모를 저장하거나 생략하면 휴식이 시작됩니다.</p>
      </div></li>
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">06</span><div>
        <h2>쉬고 나서 계속할지 선택하세요</h2>
        <p>휴식 시간이 끝나면 다음 집중을 이어갈지 묻습니다.</p>
        <ul><li><strong>다음 집중 시작:</strong> 같은 목표로 새 집중 시작</li><li><strong>아니요, 마치기:</strong> 이번 학습 마무리</li></ul>
        <p>휴식 중에도 종료할 수 있습니다. 휴식 시간은 집중 통계에 포함되지 않습니다.</p>
      </div></li>
      <li class="panel guide-step"><span class="guide-number" aria-hidden="true">07</span><div>
        <h2>다시 방문하면 지난 학습부터 확인하세요</h2>
        <p>대시보드의 <strong>지난 학습 이어가기</strong>에서 선택한 목표의 최근 완료 기록과 메모를 확인하세요.</p>
        <ul><li><strong>학습 목표:</strong> 목표 추가·수정·보관</li><li><strong>학습 기록:</strong> 완료·취소·만료 기록과 지난 메모 조회</li><li><strong>학습 통계:</strong> 날짜별 완료 횟수와 기록된 집중 시간 확인</li></ul>
        <p>며칠 쉬었다가 돌아와도 저장된 기록은 유지됩니다.</p>
      </div></li>
    </ol>

    <section class="panel guide-faq" aria-labelledby="guide-faq-title">
      <h2 id="guide-faq-title">궁금한 점이 있나요?</h2>
      <details v-for="question in questions" :key="question.title"><summary>{{ question.title }}</summary><p>{{ question.answer }}</p></details>
    </section>
    <div class="guide-start"><p class="muted">이제 나에게 맞는 목표로 첫 집중을 시작해 보세요.</p><RouterLink class="button" :to="{ name: 'home' }">대시보드로 가기 <AppIcon name="arrow" :size="18" /></RouterLink></div>
  </div>
</template>

<style scoped>
.guide-page { max-width: 860px; margin: 0 auto; }
.guide-intro, .guide-faq { padding: 28px; }
.guide-page h2 { font-size: 19px; margin: 0 0 12px; }
.guide-page p { line-height: 1.85; margin: 10px 0; overflow-wrap: anywhere; }
.guide-flow { display: flex; flex-wrap: wrap; gap: 10px; list-style: none; padding: 0; margin: 20px 0 0; counter-reset: flow; }
.guide-flow li { counter-increment: flow; background: var(--mint); color: var(--brand); border-radius: 10px; padding: 8px 12px; font-size: 14px; font-weight: 600; }
.guide-flow li::before { content: counter(flow) '. '; }
.guide-steps { list-style: none; padding: 0; margin: 24px 0; display: grid; gap: 16px; }
.guide-step { display: grid; grid-template-columns: 42px minmax(0, 1fr); gap: 18px; padding: 26px; }
.guide-number { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 14px; background: var(--mint); color: var(--brand); font-weight: 800; }
.guide-step ul { padding-left: 22px; line-height: 1.9; }
.guide-example { background: var(--canvas); border-left: 3px solid var(--selected-line); padding: 12px 16px; border-radius: 0 10px 10px 0; margin: 12px 0; color: var(--muted); }
.guide-completion { border-color: var(--selected-line); background: var(--selected); }
.guide-faq details { border-top: 1px solid var(--line); padding: 16px 0; }
.guide-faq details:last-child { padding-bottom: 0; }
.guide-faq summary { cursor: pointer; font-weight: 600; line-height: 1.7; }
.guide-faq details p { color: var(--muted); }
.guide-start { text-align: center; padding: 20px 0 12px; }
.guide-start .button { display: inline-flex; gap: 10px; text-decoration: none; background: var(--brand); color: white; }
@media (max-width: 767px) {
  .guide-intro, .guide-faq { padding: 20px; }
  .guide-step { grid-template-columns: 1fr; gap: 12px; padding: 20px; }
  .guide-page h2 { font-size: 18px; }
}
</style>
