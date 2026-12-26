import { styled } from "styled-components";
export const VolumeRow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.s5};
  font-size: ${({ theme }) => theme.fontSizes.label};
  color: ${({ theme }) => theme.colors.textBodyAlt};
  cursor: default;
`;

export const VolumeIcon = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  min-height: 24px;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-size: ${({ theme }) => theme.fontSizes.md};
  line-height: 1;
  color: inherit;
  &:hover {
    opacity: 0.75;
  }
`;

export const RangeInput = styled.input`
  accent-color: ${({ theme }) => theme.colors.accentPrimary};
  cursor: pointer;
  width: 72px;
  height: ${({ theme }) => theme.sizes.progressBar};
  vertical-align: middle;
`;
