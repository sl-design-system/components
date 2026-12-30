# @sl-design-system/angular

## 5.1.0

### Minor Changes

- [#3799](https://github.com/sl-design-system/components/pull/3799) [`61cd74d`](https://github.com/sl-design-system/components/commit/61cd74df6e1e0d9ee14f0fe610f32355d9d8268a) - Keep Angular form state in sync with SLDS form controls

  - Blur and validation events now use the callbacks Angular currently has registered, including callbacks registered after the form control directive initializes.
  - Reactive form validity updates when checkbox and radio groups finish initializing or their constraints change, without rerunning Angular validators when the component reports the same validation result.
  - Controls with `updateOn: 'blur'` now commit their value when the component loses focus instead of on every change.
  - Add a protected `getValidationErrors()` method to `FormControlElementDirective`. Directives that extend it can override this method instead of `validate()`; existing `validate()` overrides still work.

### Patch Changes

- Updated dependencies [[`08444b0`](https://github.com/sl-design-system/components/commit/08444b0dacd1096532cacd5312232a8463108da3), [`c9c7ed6`](https://github.com/sl-design-system/components/commit/c9c7ed6fe48ef6aa3eda18848787988e16adddb8), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`61cd74d`](https://github.com/sl-design-system/components/commit/61cd74df6e1e0d9ee14f0fe610f32355d9d8268a), [`c5eb9c8`](https://github.com/sl-design-system/components/commit/c5eb9c8e7a682e2dd0ef59f5091cb4e42afc2af4), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`a15c3a8`](https://github.com/sl-design-system/components/commit/a15c3a8173685fef0e726956a67822c070f68866), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`817e64e`](https://github.com/sl-design-system/components/commit/817e64ed4d77c1629b0f7126707214ab9d83a118), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`683ab85`](https://github.com/sl-design-system/components/commit/683ab85e6cbb5abf11fac7924ac7bc877bc6dec9)]:
  - @sl-design-system/locales@0.6.0
  - @sl-design-system/select@2.4.3
  - @sl-design-system/form@1.8.0
  - @sl-design-system/checkbox@2.4.4
  - @sl-design-system/radio-group@1.3.3
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/combobox@0.3.3
  - @sl-design-system/time-field@0.3.4
  - @sl-design-system/text-area@1.3.0
  - @sl-design-system/number-field@0.2.3
  - @sl-design-system/icon@1.4.7
  - @sl-design-system/switch@2.1.1

## 5.0.1

### Patch Changes

- Updated dependencies [[`f2e06b9`](https://github.com/sl-design-system/components/commit/f2e06b99db6014649e20cf6edff9660b5ebe4031), [`839e31f`](https://github.com/sl-design-system/components/commit/839e31febabf9f351617fc4287673016f0a3742b), [`f2e06b9`](https://github.com/sl-design-system/components/commit/f2e06b99db6014649e20cf6edff9660b5ebe4031), [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957), [`ccab9a2`](https://github.com/sl-design-system/components/commit/ccab9a2576fe970febfa730c690eb71bac12559a)]:
  - @sl-design-system/form@1.7.0
  - @sl-design-system/switch@2.1.0
  - @sl-design-system/icon@1.4.6
  - @sl-design-system/locales@0.5.0

## 5.0.0

### Major Changes

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Upgrade to Angular 22

  The package is now built with Angular 22, and `^22.0.0` has been added to the supported `@angular/core` and `@angular/forms` peer dependency ranges alongside 19, 20 and 21. No component APIs changed.

### Patch Changes

- Updated dependencies [[`064ad56`](https://github.com/sl-design-system/components/commit/064ad561281faab7e431e6316d32759420ac0042), [`9d4d49b`](https://github.com/sl-design-system/components/commit/9d4d49be891a01f1c36895fe816ae451689dfc33), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`064ad56`](https://github.com/sl-design-system/components/commit/064ad561281faab7e431e6316d32759420ac0042), [`0dfa9a8`](https://github.com/sl-design-system/components/commit/0dfa9a84b1fa83d9b38d0b0145fa0e4f7731101d), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`f5207d1`](https://github.com/sl-design-system/components/commit/f5207d132805c4a4e6f7253057babb8cc70705c4), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`a05ffb3`](https://github.com/sl-design-system/components/commit/a05ffb3038b7846331fcc898843c26fbab1a2eff)]:
  - @sl-design-system/combobox@0.3.0
  - @sl-design-system/locales@0.4.1
  - @sl-design-system/checkbox@2.4.0
  - @sl-design-system/form@1.5.0
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/number-field@0.2.1
  - @sl-design-system/radio-group@1.3.0
  - @sl-design-system/select@2.4.0
  - @sl-design-system/switch@2.0.0
  - @sl-design-system/text-area@1.2.1
  - @sl-design-system/text-field@1.7.1
  - @sl-design-system/time-field@0.3.0
  - @sl-design-system/link@0.0.2

## 4.2.0

### Minor Changes

- [#3368](https://github.com/sl-design-system/components/pull/3368) [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03) - Use the new tooltip implementation

  The tooltip directive has been updated to use the new tooltip implementation. This means that the tooltip is now created as a separate element and positioned using the `for` attribute. The old implementation, which used a lazy loader, has been removed. The API of the tooltip directive remains the same, but the DOM structure may have changed.

  The directive also no longer creates an `<sl-tooltip>` element when the tooltip text is empty. Previously an empty tooltip was always inserted, which gave the anchor element an empty accessible name or description. The tooltip is now created as soon as the text becomes non-empty and removed again when it becomes empty.

- [#3608](https://github.com/sl-design-system/components/pull/3608) [`7636569`](https://github.com/sl-design-system/components/commit/7636569f9a8bec91542f2bb5c42c0665fe12c303) - Add support for setting tooltip `type` through the `slTooltip` directive input.
  The directive now accepts an object value (`{ text, type }`) in addition to a string, so tooltips can use `label` or `description` semantics.

### Patch Changes

- Updated dependencies [[`6fcae28`](https://github.com/sl-design-system/components/commit/6fcae285fa32e17026b3267c8075c78c6e009af5), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`945f701`](https://github.com/sl-design-system/components/commit/945f7019fee11d3be53374c2516dcfe4e3600f92), [`ac75744`](https://github.com/sl-design-system/components/commit/ac75744df5693d272123778b53bba368992dad2c), [`df49009`](https://github.com/sl-design-system/components/commit/df490090ace75a4463a3f9f3e877b4b8d7e8957f), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`101ff8e`](https://github.com/sl-design-system/components/commit/101ff8ed072142b2fc8259ffec961e50b7a34612), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`318505d`](https://github.com/sl-design-system/components/commit/318505dbab6aae74f5638d2d6378a0f34c694030), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`249b261`](https://github.com/sl-design-system/components/commit/249b261b85d36ace190d8eb80e0ec460377a8ac4), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`945f701`](https://github.com/sl-design-system/components/commit/945f7019fee11d3be53374c2516dcfe4e3600f92)]:
  - @sl-design-system/combobox@0.2.0
  - @sl-design-system/text-field@1.7.0
  - @sl-design-system/locales@0.4.0
  - @sl-design-system/link@0.0.1
  - @sl-design-system/select@2.3.0
  - @sl-design-system/checkbox@2.3.0
  - @sl-design-system/number-field@0.2.0
  - @sl-design-system/time-field@0.2.0
  - @sl-design-system/text-area@1.2.0
  - @sl-design-system/form@1.4.3
  - @sl-design-system/radio-group@1.2.1
  - @sl-design-system/switch@1.2.1

## 4.1.1

### Patch Changes

- Updated dependencies [[`20a1178`](https://github.com/sl-design-system/components/commit/20a1178f0f1548bd083df7d337ecba443daf579f), [`d80e747`](https://github.com/sl-design-system/components/commit/d80e74722b5229782b663d3b583beaeb1e48fb96), [`43a7273`](https://github.com/sl-design-system/components/commit/43a727325e6db87d8cbe71f5f4bc900b98996f56), [`40304dd`](https://github.com/sl-design-system/components/commit/40304ddcd4d74cf94a51ada5729a31ff05437f5e), [`20a1178`](https://github.com/sl-design-system/components/commit/20a1178f0f1548bd083df7d337ecba443daf579f), [`fc60898`](https://github.com/sl-design-system/components/commit/fc60898ea3c7b5b234a13c6bf157e89528f3a11f), [`3463445`](https://github.com/sl-design-system/components/commit/3463445833fe1d6993017c5b357ede54c34be09b), [`40304dd`](https://github.com/sl-design-system/components/commit/40304ddcd4d74cf94a51ada5729a31ff05437f5e), [`5993ed3`](https://github.com/sl-design-system/components/commit/5993ed3c3826cae829b7e67917a0e77399da04eb)]:
  - @sl-design-system/combobox@0.1.8
  - @sl-design-system/number-field@0.1.9
  - @sl-design-system/locales@0.3.0
  - @sl-design-system/form@1.4.0
  - @sl-design-system/select@2.1.4

## 4.1.0

### Minor Changes

- [#3012](https://github.com/sl-design-system/components/pull/3012) [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c) - Add `DateFieldDirective` for `<sl-date-field>`

- [#2950](https://github.com/sl-design-system/components/pull/2950) [`c5b7466`](https://github.com/sl-design-system/components/commit/c5b746664936488023c610f1886a0dcd8de401f6) - A new `MessageDialogService` for Angular applications that simplifies opening and managing message dialogs programmatically.
  The service provides methods to display confirmation, alert, and custom message dialogs with proper lifecycle management and Angular integration.
  Dialogs can be created with simple text messages or by passing custom Angular components for more complex scenarios.

### Patch Changes

- Updated dependencies [[`6470631`](https://github.com/sl-design-system/components/commit/64706319468be7753a04742dd0d0920912076eec), [`6470631`](https://github.com/sl-design-system/components/commit/64706319468be7753a04742dd0d0920912076eec), [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`a8d2247`](https://github.com/sl-design-system/components/commit/a8d22476ef580f2534bf3e585d72e5d8db8313dc), [`5616832`](https://github.com/sl-design-system/components/commit/561683221a54010ff326b449468769597e22fb10), [`771727b`](https://github.com/sl-design-system/components/commit/771727b4fa8ef952c01f72f9548ba6c74d9cb02d), [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf), [`c303b6a`](https://github.com/sl-design-system/components/commit/c303b6a3fe7656b6ccd9e53c92e9d2d13099761f), [`5616832`](https://github.com/sl-design-system/components/commit/561683221a54010ff326b449468769597e22fb10), [`f82f7e9`](https://github.com/sl-design-system/components/commit/f82f7e94cb966f02f62fd1ff0c9f2d7d4144cf75), [`ae8b9da`](https://github.com/sl-design-system/components/commit/ae8b9da97d3e5adc0a9ecb8feabec67699893bcc), [`be0e099`](https://github.com/sl-design-system/components/commit/be0e0996c91a261fd8de5f8701d084268929fc17), [`ddf0175`](https://github.com/sl-design-system/components/commit/ddf0175ec6f60add915c485e45c77511cf4c4664), [`771727b`](https://github.com/sl-design-system/components/commit/771727b4fa8ef952c01f72f9548ba6c74d9cb02d), [`49eab13`](https://github.com/sl-design-system/components/commit/49eab1323d08cb12f995d20845391009cdb4217d)]:
  - @sl-design-system/locales@0.2.0
  - @sl-design-system/time-field@0.1.0
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/combobox@0.1.7
  - @sl-design-system/select@2.1.2
  - @sl-design-system/form@1.3.5
  - @sl-design-system/switch@1.1.7
  - @sl-design-system/checkbox@2.1.9
  - @sl-design-system/number-field@0.1.7
  - @sl-design-system/radio-group@1.1.8
  - @sl-design-system/text-area@1.1.7
  - @sl-design-system/text-field@1.6.8

## 4.0.1

### Patch Changes

- [#2831](https://github.com/sl-design-system/components/pull/2831) [`6ebd73f`](https://github.com/sl-design-system/components/commit/6ebd73f8ccdba56be970ce5ab60a725a50d16000) - Changed the filename for combobox and added it to the list of exported components in the public api

- Updated dependencies [[`7f4bce7`](https://github.com/sl-design-system/components/commit/7f4bce770a362d17ea3465219a4f8f6a1bfbdb13)]:
  - @sl-design-system/text-area@1.1.5

## 4.0.0

### Major Changes

- [#2865](https://github.com/sl-design-system/components/pull/2865) [`d354e0d`](https://github.com/sl-design-system/components/commit/d354e0d89aca54203b509cab75f67de4f9475ee6) - - **IMPORTANT**: This version adds support for Angular 21 and requires:
  - Angular 19.0 or higher (tested with Angular 21.0) This means that support for Angular 18 is removed.
  - TypeScript 5.9.0 or higher
  - If upgrading from an older version, ensure your application meets these requirements

### Patch Changes

- Updated dependencies [[`f676dd5`](https://github.com/sl-design-system/components/commit/f676dd52c83ef2f3429d9a393b5ec634fc05bf0e), [`39b286c`](https://github.com/sl-design-system/components/commit/39b286c8937f2f9d8339864d44a1c666e50ec6ea), [`ff5b844`](https://github.com/sl-design-system/components/commit/ff5b8447d854505f9d8619f2d7489d909dd757d0), [`d807cb2`](https://github.com/sl-design-system/components/commit/d807cb22702dc5ac1399cf0528f9ceeeb1f09f60), [`c8eab5b`](https://github.com/sl-design-system/components/commit/c8eab5b28863fa41981a6e9f7e7caa7db5766ba0)]:
  - @sl-design-system/icon@1.4.1
  - @sl-design-system/select@2.1.0
  - @sl-design-system/time-field@0.0.2

## 3.4.0

### Minor Changes

- [#2618](https://github.com/sl-design-system/components/pull/2618) [`1115612`](https://github.com/sl-design-system/components/commit/1115612e1fdf4ee38d9e484e92cc324e767f0e56) - Add support for `<sl-time-field>`:
  - Added `TimeFieldDirective` to handle form binding
  - Added `TimeFieldComponent` wrapper around `<sl-time-field>`

### Patch Changes

- Updated dependencies [[`1115612`](https://github.com/sl-design-system/components/commit/1115612e1fdf4ee38d9e484e92cc324e767f0e56), [`09a1533`](https://github.com/sl-design-system/components/commit/09a1533558b2e16baa0d118b8348ee444e169854), [`1115612`](https://github.com/sl-design-system/components/commit/1115612e1fdf4ee38d9e484e92cc324e767f0e56), [`c76f3c8`](https://github.com/sl-design-system/components/commit/c76f3c86cc289be16bdf7ad4ec09baf910d67361), [`61989c4`](https://github.com/sl-design-system/components/commit/61989c46d7592bad8e48e6e29866a87ed222a229), [`e2543df`](https://github.com/sl-design-system/components/commit/e2543df011b9d65b8e11a07323b3712f52859e0e)]:
  - @sl-design-system/locales@0.1.0
  - @sl-design-system/form@1.3.1
  - @sl-design-system/time-field@0.0.1
  - @sl-design-system/icon@1.3.1
  - @sl-design-system/checkbox@2.1.6

## 3.3.0

### Minor Changes

- [#2615](https://github.com/sl-design-system/components/pull/2615) [`e5fa66b`](https://github.com/sl-design-system/components/commit/e5fa66b00e9b89445a724890e28e6ba12dc19b92) - Add `ComboboxDirective` to forms

- [#2512](https://github.com/sl-design-system/components/pull/2512) [`fcc7864`](https://github.com/sl-design-system/components/commit/fcc786484858d74bd8c93a40a6bb10b5f2d7664d) - - Add explicit `markForChanges()` to all `ControlValueAccessor` directives

  - Add support for the `<sl-number-field>` component:
    - Added `NumberFieldComponent` for exposing the web component API within Angular
    - Added `NumberFieldDirective` for Angular form integration

  The above work the same as the existing bindings (for `<sl-text-field>` for example).

### Patch Changes

- [#2447](https://github.com/sl-design-system/components/pull/2447) [`501a119`](https://github.com/sl-design-system/components/commit/501a1195d8d4cdb0d1a85b1fee1e4d2d7b36c41a) - Added missing peer dependencies: `dialog` and `tooltip`.

- Updated dependencies [[`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141), [`e5fa66b`](https://github.com/sl-design-system/components/commit/e5fa66b00e9b89445a724890e28e6ba12dc19b92), [`588dae3`](https://github.com/sl-design-system/components/commit/588dae331fdc6ee20ea1ac25dd020070e2f3e694)]:
  - @sl-design-system/select@2.0.5
  - @sl-design-system/combobox@0.1.5
  - @sl-design-system/radio-group@1.1.5
  - @sl-design-system/text-field@1.6.6
  - @sl-design-system/text-area@1.1.4
  - @sl-design-system/checkbox@2.1.5
  - @sl-design-system/switch@1.1.5
  - @sl-design-system/form@1.3.0
  - @sl-design-system/number-field@0.1.5
  - @sl-design-system/icon@1.3.0

## 3.2.0

### Minor Changes

- [#2071](https://github.com/sl-design-system/components/pull/2071) [`9c6c5f0`](https://github.com/sl-design-system/components/commit/9c6c5f0cd9886f085af188e41f9a941c292aed92) - Add new `DialogService` that can be used for opening (by passing a component reference) and managing dialogs in Angular apps. Provides methods to show dialogs with custom components, pass data, and handle dialog lifecycle events. Tracks all opened dialogs and allows closing them programmatically.

### Patch Changes

- Updated dependencies [[`e973712`](https://github.com/sl-design-system/components/commit/e973712439e562714aa0dfe427f88288a8ab78eb), [`ea31f40`](https://github.com/sl-design-system/components/commit/ea31f4082be6b0ae423e0feded698f679046f7b9), [`5748337`](https://github.com/sl-design-system/components/commit/574833761ff5d1965f21ded94c26f1ff42272420), [`7371487`](https://github.com/sl-design-system/components/commit/7371487bd75cfceca454c243d199c572378d726f), [`919f116`](https://github.com/sl-design-system/components/commit/919f1168712569c5022a4ad6840fbce692ce6ea0)]:
  - @sl-design-system/icon@1.2.1
  - @sl-design-system/radio-group@1.1.4
  - @sl-design-system/form@1.2.4
  - @sl-design-system/text-field@1.6.5

## 3.1.0

### Minor Changes

- [#2080](https://github.com/sl-design-system/components/pull/2080) [`5dd2eac`](https://github.com/sl-design-system/components/commit/5dd2eacbf7e623455ff8e8f0ac4fc1d07798f34e) - Add support for Angular 20

### Patch Changes

- Updated dependencies [[`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e), [`a343e29`](https://github.com/sl-design-system/components/commit/a343e298d6b65966e04b3fbfc3598305a29bf1cc), [`d115aa5`](https://github.com/sl-design-system/components/commit/d115aa5a81b8b09ed29e5ad8b47385447ace43d0), [`094e4c7`](https://github.com/sl-design-system/components/commit/094e4c7d9e975e7e7a2d28e80d1c6980786492da)]:
  - @sl-design-system/locales@0.0.13
  - @sl-design-system/select@2.0.4
  - @sl-design-system/checkbox@2.1.4
  - @sl-design-system/form@1.2.3
  - @sl-design-system/radio-group@1.1.3
  - @sl-design-system/text-area@1.1.3
  - @sl-design-system/text-field@1.6.4
  - @sl-design-system/switch@1.1.4

## 3.0.0

### Major Changes

- [#1682](https://github.com/sl-design-system/components/pull/1682) [`edbc0e4`](https://github.com/sl-design-system/components/commit/edbc0e49ffef09a55248e68f783a6c5a2f1cd44b) - Upgrade to Angular 18 and drop support for 17

### Minor Changes

- [#1794](https://github.com/sl-design-system/components/pull/1794) [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb) - Replace `<sl-select-option>` with `<sl-option>`

## 2.0.0

### Major Changes

- [#1456](https://github.com/sl-design-system/components/pull/1456) [`347418f`](https://github.com/sl-design-system/components/commit/347418fa98477365f5bc0aef1c70c9da4579f2a4) - BREAKING: Split entrypoints

  This change splits the wrappers for each web component package into their own secondary entrypoints.

  Before: `import { ButtonComponent } from '@sl-design-system/angular';`

  After: `import { ButtonComponent } from '@sl-design-system/angular/button';`

  This also moves the form bindings to `@sl-design-system/angular/forms`.

  This change is necessary to allow you to pick-and-choose which components you want to use in your application. This is a workaround because Angular creates Flattened ESM (FESM) bundles which include all components in a single file. This requires users to include _all_ web components in their application, even if they only use one.

### Patch Changes

- [#1446](https://github.com/sl-design-system/components/pull/1446) [`5dab445`](https://github.com/sl-design-system/components/commit/5dab445f7f4fee90b27b7142dfaa493baa278cb0) - Fix incorrect Angular dependencies to be on 17 or 18

- [#1479](https://github.com/sl-design-system/components/pull/1479) [`5c4063e`](https://github.com/sl-design-system/components/commit/5c4063ed63560ca3e07940492653d23a4ec009d8) - Add proper tooltip cleanup

## 1.0.1

### Patch Changes

- [#1296](https://github.com/sl-design-system/components/pull/1296) [`39a4cb2`](https://github.com/sl-design-system/components/commit/39a4cb206ad923862c902b3ac7dddd4ae5b87746) - Update to use the new TextField generic type

## 1.0.0

### Major Changes

- [#1281](https://github.com/sl-design-system/components/pull/1281) [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805) - First stable release

### Minor Changes

- [#1248](https://github.com/sl-design-system/components/pull/1248) [`fdf9a90`](https://github.com/sl-design-system/components/commit/fdf9a90e4621fb9c865ee307b9abd29ff03722ca) - Rename `<sl-textarea>` to `<sl-text-area>` to match `<sl-text-field>`

## 0.2.0

### Minor Changes

- [#1210](https://github.com/sl-design-system/components/pull/1210) [`c3c9de6`](https://github.com/sl-design-system/components/commit/c3c9de6590f5abd1d8010186df127a665ee303b5) - Various improvements:

  - Remove the `FormsModule` and make all form directives standalone

  This is a breaking change and the reason for the minor version bump. If you are using the `FormsModule` in
  your Angular app, you will need to remove it and import the form directives you are using individually.

  - Generate Angular wrappers for all public web components

  This will make it easier to use the components in Angular apps. You only need to import a specific component
  to be able to get Angular bindings and type safety. This also removes the need for specifying the `CUSTOM_ELEMENTS_SCHEMA`
  everywhere.

  - Add `slTooltip` directive for ease-of-use in Angular

  This is syntactic sugar for the `sl-tooltip` web component. It allows you to use the `slTooltip` directive on any
  element by passing in the tooltip content as an input.

## 0.1.7

### Patch Changes

- [#1185](https://github.com/sl-design-system/components/pull/1185) [`d377313`](https://github.com/sl-design-system/components/commit/d377313f5e5a9c3b3931732a5aa0f598ceabb29d) - Update dependencies

- [#1194](https://github.com/sl-design-system/components/pull/1194) [`244d50f`](https://github.com/sl-design-system/components/commit/244d50f46ee4c87aab26e167c8ca5b200c1d30c2) - Fix missing dependencies on web components

## 0.1.6

### Patch Changes

- [#1078](https://github.com/sl-design-system/components/pull/1078) [`c682819`](https://github.com/sl-design-system/components/commit/c68281990d696106c99df9aed579ab316e6c7ec9) - Updated Angular peerDependencies

## 0.1.5

### Patch Changes

- [#1026](https://github.com/sl-design-system/components/pull/1026) [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b) - Bump dependencies

## 0.1.4

### Patch Changes

- [#937](https://github.com/sl-design-system/components/pull/937) [`e4e94cb`](https://github.com/sl-design-system/components/commit/e4e94cbae85ef09c029920db0cb0ac9c92939097) - Bump minor angular version

## 0.1.3

### Patch Changes

- [#900](https://github.com/sl-design-system/components/pull/900) [`cf53c91`](https://github.com/sl-design-system/components/commit/cf53c91431aa014d9345a99a8c2a5f803d2c0f10) - Fix version not updating during release

## 0.1.2

### Patch Changes

- [#898](https://github.com/sl-design-system/components/pull/898) [`d572bb6`](https://github.com/sl-design-system/components/commit/d572bb663a2225608e435638b23047b6750fbd2f) - Bump version to fix release process

## 0.1.1

### Patch Changes

- [#872](https://github.com/sl-design-system/components/pull/872) [`da5784c`](https://github.com/sl-design-system/components/commit/da5784ca4aec18bdd1b5326274e59e803d7859ec) - Add form control directives for select and switch

- [#872](https://github.com/sl-design-system/components/pull/872) [`da5784c`](https://github.com/sl-design-system/components/commit/da5784ca4aec18bdd1b5326274e59e803d7859ec) - Refactor project setup
