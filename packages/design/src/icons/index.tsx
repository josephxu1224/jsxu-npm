import { createIcon } from './create-icon'

export type { IconProps } from './create-icon'

export const ArrowRightIcon = createIcon(
  'ArrowRightIcon',
  <>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </>,
)

export const CheckIcon = createIcon('CheckIcon', <path d="M20 6 9 17l-5-5" />)

export const ChevronDownIcon = createIcon(
  'ChevronDownIcon',
  <path d="m6 9 6 6 6-6" />,
)

export const XIcon = createIcon(
  'XIcon',
  <>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </>,
)

export const SpinnerIcon = createIcon(
  'SpinnerIcon',
  <path d="M21 12a9 9 0 1 1-6.219-8.56" />,
)
