// 결정 0005: ESLint + typescript-eslint(타입 정보를 쓰는 엄격한 규칙). 형식은 Prettier가 맡는다.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**', 'node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // 숫자를 문장에 넣는 일이 많다(프렛 번호, 반음 수). 숫자는 허용한다.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // 구조 분해로 필드를 빼낼 때(const { a, ...rest }) 빼낸 변수는 쓰지 않아도 된다
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],

      // 가독성: 이름은 뜻이 보이게, 함수는 짧고 단순하게
      'id-length': [
        'error',
        { min: 2, properties: 'never', exceptions: ['i', 'j', 'k', 'n', '_'] },
      ],
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'default', format: ['camelCase'], leadingUnderscore: 'allow' },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE'] },
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: 'objectLiteralProperty', format: null },
        { selector: 'typeProperty', format: null },
        { selector: 'import', format: null },
      ],
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      // Prettier는 긴 문자열 템플릿을 자르지 않는다. 100자 제한을 템플릿에도 건다.
      // 일반 문자열(문제 은행 문장 등 데이터)은 예외. max-len은 ESLint 11까지 제공된다.
      'max-len': [
        'error',
        { code: 100, ignoreStrings: true, ignoreUrls: true, ignoreRegExpLiterals: true },
      ],
    },
  },
  {
    // 테스트: 원본 코드를 vm으로 실행해 비교하므로 타입이 없는 값을 다루고, 표 형태의 긴 테스트가 있다.
    files: ['test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      'max-lines-per-function': 'off',
      complexity: 'off',
      'max-depth': 'off',
    },
  },
  {
    // 원본 함수를 원본 이름(N, NS, ns …) 그대로 불러 비교하는 파일
    files: ['test/helpers/original.ts'],
    rules: { '@typescript-eslint/naming-convention': 'off', 'id-length': 'off' },
  },
  {
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
);
