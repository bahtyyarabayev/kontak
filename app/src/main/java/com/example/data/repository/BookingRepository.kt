package com.example.data.repository

import com.example.data.dao.OdaDao
import com.example.data.dao.RezervasyonDao
import com.example.data.dao.UserDao
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.data.model.User
import kotlinx.coroutines.flow.Flow

class BookingRepository(
    private val userDao: UserDao,
    private val odaDao: OdaDao,
    private val rezervasyonDao: RezervasyonDao
) {
    suspend fun getUserById(uid: String): User? = userDao.getUserById(uid)

    suspend fun insertUser(user: User) = userDao.insertUser(user)

    fun getOdalarByUser(userId: String): Flow<List<OdaModel>> = odaDao.getOdalarByUser(userId)

    suspend fun insertOda(oda: OdaModel) = odaDao.insertOda(oda)

    suspend fun updateOda(oda: OdaModel) = odaDao.updateOda(oda)

    suspend fun deleteOda(oda: OdaModel) = odaDao.deleteOda(oda)

    fun getRezervasyonlarByUser(userId: String): Flow<List<RezervasyonModel>> = rezervasyonDao.getRezervasyonlarByUser(userId)

    suspend fun insertRezervasyon(rezervasyon: RezervasyonModel) = rezervasyonDao.insertRezervasyon(rezervasyon)

    suspend fun updateRezervasyon(rezervasyon: RezervasyonModel) = rezervasyonDao.updateRezervasyon(rezervasyon)

    suspend fun deleteRezervasyon(rezervasyon: RezervasyonModel) = rezervasyonDao.deleteRezervasyon(rezervasyon)
}
