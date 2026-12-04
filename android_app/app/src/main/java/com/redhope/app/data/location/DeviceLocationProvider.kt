package com.redhope.app.data.location

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Address
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.util.Locale
import kotlin.coroutines.resume

data class ResolvedDeviceLocation(
    val latitude: Double,
    val longitude: Double,
    val addressLine: String? = null,
    val city: String? = null,
    val district: String? = null,
    val state: String? = null,
    val pincode: String? = null
)

object DeviceLocationProvider {

    fun hasLocationPermission(context: Context): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    @SuppressLint("MissingPermission")
    suspend fun fetchCurrentLocation(context: Context): Result<ResolvedDeviceLocation> {
        if (!hasLocationPermission(context)) {
            return Result.failure(IllegalStateException("Location permission not granted."))
        }

        val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
            ?: return Result.failure(IllegalStateException("Location service unavailable."))

        val location = resolveBestLocation(context, locationManager)
            ?: return Result.failure(
                IllegalStateException("Unable to determine GPS location. Please enable location services or enter your city manually.")
            )

        val resolved = reverseGeocode(context, location.latitude, location.longitude)
        return Result.success(
            resolved.copy(
                latitude = location.latitude,
                longitude = location.longitude
            )
        )
    }

    @SuppressLint("MissingPermission")
    private suspend fun resolveBestLocation(
        context: Context,
        locationManager: LocationManager
    ): Location? {
        val providers = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                add(LocationManager.FUSED_PROVIDER)
            }
            add(LocationManager.GPS_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            add(LocationManager.PASSIVE_PROVIDER)
        }.filter { provider ->
            runCatching { locationManager.isProviderEnabled(provider) }.getOrDefault(false)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            for (provider in providers) {
                val fresh = requestSingleCurrentLocation(context, locationManager, provider)
                if (fresh != null) return fresh
            }
        }

        return providers
            .mapNotNull { provider ->
                runCatching { locationManager.getLastKnownLocation(provider) }.getOrNull()
            }
            .maxByOrNull { it.time }
    }

    @SuppressLint("MissingPermission")
    private suspend fun requestSingleCurrentLocation(
        context: Context,
        locationManager: LocationManager,
        provider: String
    ): Location? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return null
        return suspendCancellableCoroutine { cont ->
            val cancellationSignal = CancellationSignal()
            cont.invokeOnCancellation { cancellationSignal.cancel() }
            runCatching {
                locationManager.getCurrentLocation(
                    provider,
                    cancellationSignal,
                    ContextCompat.getMainExecutor(context)
                ) { location ->
                    if (cont.isActive) cont.resume(location)
                }
            }.onFailure {
                if (cont.isActive) cont.resume(null)
            }
        }
    }

    private suspend fun reverseGeocode(
        context: Context,
        latitude: Double,
        longitude: Double
    ): ResolvedDeviceLocation = withContext(Dispatchers.IO) {
        if (!Geocoder.isPresent()) return@withContext ResolvedDeviceLocation(latitude, longitude)
        val geocoder = Geocoder(context, Locale.getDefault())
        val addresses: List<Address> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            suspendCancellableCoroutine { cont ->
                runCatching {
                    geocoder.getFromLocation(latitude, longitude, 1) { list ->
                        if (cont.isActive) cont.resume(list)
                    }
                }.onFailure {
                    if (cont.isActive) cont.resume(emptyList())
                }
            }
        } else {
            @Suppress("DEPRECATION")
            runCatching { geocoder.getFromLocation(latitude, longitude, 1).orEmpty() }
                .getOrDefault(emptyList())
        }
        val first = addresses.firstOrNull()
        val addressLine = listOfNotNull(
            first?.subThoroughfare,
            first?.thoroughfare,
            first?.subLocality
        )
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .distinct()
            .joinToString(", ")
            .ifBlank { first?.getAddressLine(0)?.substringBefore(",")?.trim() }
        val city = first?.locality ?: first?.subAdminArea
        val district = first?.subAdminArea ?: first?.locality
        val state = first?.adminArea
        val pincode = first?.postalCode
        ResolvedDeviceLocation(
            latitude = latitude,
            longitude = longitude,
            addressLine = addressLine?.takeIf { it.isNotBlank() },
            city = city?.takeIf { it.isNotBlank() },
            district = district?.takeIf { it.isNotBlank() },
            state = state?.takeIf { it.isNotBlank() },
            pincode = pincode?.takeIf { it.isNotBlank() }
        )
    }
}
