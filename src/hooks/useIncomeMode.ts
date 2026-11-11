import { useEffect, useRef } from 'react';
import { usePersistedState2 } from './usePersistedState';
import { DEFAULT_VALUES } from '../utils/constants';
import { EAllStates, EPageNames } from '../utils/types';
import {
  formatAnnualNoi,
  isNoiMode,
  type IncomeMode,
} from '../utils/incomeMode';
import { removeCommas } from '../utils/utils';

export function useIncomeMode(
  page: EPageNames,
  queryParams: URLSearchParams,
  derivedAnnualNoi: number,
  syncGrossFromAnnualNoi: (annualNoi: number) => void
) {
  const defaults = DEFAULT_VALUES[page];
  const [incomeMode, setIncomeMode] = usePersistedState2(
    page,
    EAllStates.incomeMode,
    defaults.incomeMode,
    queryParams
  );
  const [annualNoi, setAnnualNoi] = usePersistedState2(
    page,
    EAllStates.noi,
    defaults.noi,
    queryParams
  );

  const noiMode = isNoiMode(incomeMode);
  const syncRef = useRef(syncGrossFromAnnualNoi);
  syncRef.current = syncGrossFromAnnualNoi;

  const setMode = (next: IncomeMode) => {
    const nextIsNoi = isNoiMode(next);
    if (nextIsNoi === noiMode) {
      return;
    }
    if (nextIsNoi) {
      setAnnualNoi(formatAnnualNoi(derivedAnnualNoi));
    }
    setIncomeMode(next);
  };

  useEffect(() => {
    if (!noiMode) {
      return;
    }
    syncRef.current(removeCommas(annualNoi));
  }, [noiMode, annualNoi]);

  return {
    incomeMode,
    noiMode,
    annualNoi,
    setAnnualNoi,
    setMode,
  };
}
