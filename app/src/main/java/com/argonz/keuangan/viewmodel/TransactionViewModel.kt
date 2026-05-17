package com.argonz.keuangan.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.argonz.keuangan.data.database.KeuanganDatabase
import com.argonz.keuangan.data.model.Transaction
import com.argonz.keuangan.data.model.TransactionType
import com.argonz.keuangan.data.repository.TransactionRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

class TransactionViewModel(application: Application) : AndroidViewModel(application) {

    private val repository: TransactionRepository

    val allTransactions: StateFlow<List<Transaction>>
    val totalIncome: StateFlow<Double>
    val totalExpense: StateFlow<Double>
    val balance: StateFlow<Double>

    init {
        val dao = KeuanganDatabase.getDatabase(application).transactionDao()
        repository = TransactionRepository(dao)

        allTransactions = repository.allTransactions
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

        totalIncome = repository.totalIncome
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0.0)

        totalExpense = repository.totalExpense
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0.0)

        balance = combine(totalIncome, totalExpense) { income, expense ->
            income - expense
        }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0.0)
    }

    fun addTransaction(
        title: String,
        amount: Double,
        type: TransactionType,
        category: String,
        note: String = ""
    ) {
        viewModelScope.launch {
            val transaction = Transaction(
                title = title,
                amount = amount,
                type = type,
                category = category,
                note = note
            )
            repository.insertTransaction(transaction)
        }
    }

    fun deleteTransaction(transaction: Transaction) {
        viewModelScope.launch {
            repository.deleteTransaction(transaction)
        }
    }

    fun deleteTransactionById(id: Long) {
        viewModelScope.launch {
            repository.deleteTransactionById(id)
        }
    }

    fun getRecentTransactions(limit: Int = 5): Flow<List<Transaction>> {
        return allTransactions.map { it.take(limit) }
    }
}
