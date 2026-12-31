// npm install 때 올리기 전 검사를 켠다. 배포 서버처럼 git이 없는 곳에서는 조용히 넘어간다
import { execSync } from 'node:child_process';
try {
  execSync('git config core.hooksPath .githooks', { stdio: 'ignore' });
} catch {
  // 켤 저장소가 없다
}
