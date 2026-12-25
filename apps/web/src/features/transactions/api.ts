import { transactionListSchema, type TransactionQuery } from '@adledger/schemas'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/vue-query'
import { toValue, type MaybeRefOrGetter } from 'vue'
import { request, send } from '@/shared/lib/http'

export const useTransactions = (query: MaybeRefOrGetter<TransactionQuery>) =>
  useQuery({
    queryKey: ['transactions', query],
    queryFn: ({ signal }) =>
      request(transactionListSchema, '/transactions', { query: toValue(query), signal }),
    placeholderData: keepPreviousData,
  })

/** The file holds every row that matches the filters, not just the current page. */
export const useTransactionsExport = () =>
  useMutation({
    mutationFn: async (query: TransactionQuery) => {
      const response = await send('/transactions/export', { query })
      return response.blob()
    },
  })
