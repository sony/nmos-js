import { forwardRef } from 'react';
import { Typography } from '@mui/material';

import { styled } from '@mui/material/styles';

export const InlineTypography = forwardRef(({ style, ...props }, ref) => (
    <Typography style={{ display: 'inline', ...style }} {...props} ref={ref} />
));

export const hintStyle = theme => ({
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textDecorationColor: theme.palette.text.disabled,
});

const HintTypography = styled(InlineTypography)(({ theme }) =>
    hintStyle(theme)
);

export default HintTypography;
