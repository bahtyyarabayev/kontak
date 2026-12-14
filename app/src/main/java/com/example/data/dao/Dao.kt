package com.example.data.dao

import androidx.room.*
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.data.model.User
import kotlinx.coroutines.flow.Flow

@Dao
interface UserDao {
    @Query("SELECT * FROM users WHERE id = :uid LIMIT 1")
    suspend fun getUserById(uid: String): User?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertUser(user: User)
}

@Dao
interface OdaDao {
    @Query("SELECT * FROM odalar WHERE userId = :userId ORDER BY isim ASC")
    fun getOdalarByUser(userId: String): Flow<List<OdaModel>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOda(oda: OdaModel)

    @Update
    suspend fun updateOda(oda: OdaModel)

    @Delete
    suspend fun deleteOda(oda: OdaModel)
}

@Dao
interface RezervasyonDao {
    @Query("SELECT * FROM rezervasyonlar WHERE userId = :userId")
    fun getRezervasyonlarByUser(userId: String): Flow<List<RezervasyonModel>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertRezervasyon(rezervasyon: RezervasyonModel)

    @Update
    suspend fun updateRezervasyon(rezervasyon: RezervasyonModel)

    @Delete
    suspend fun deleteRezervasyon(rezervasyon: RezervasyonModel)
}
