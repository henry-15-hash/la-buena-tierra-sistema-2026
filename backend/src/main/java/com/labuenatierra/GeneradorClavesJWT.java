
package com.labuenatierra;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;

public class GeneradorClavesJWT {

    public static void main(String[] args) throws Exception {

        KeyPairGenerator generador =
                KeyPairGenerator.getInstance("RSA");

        generador.initialize(3072);

        KeyPair claves = generador.generateKeyPair();

        Path carpeta = Path.of(
                "src", "main", "resources"
        );

        Files.createDirectories(carpeta);

        guardar(
                carpeta.resolve("privateKey.pem"),
                "PRIVATE KEY",
                claves.getPrivate().getEncoded()
        );

        guardar(
                carpeta.resolve("publicKey.pem"),
                "PUBLIC KEY",
                claves.getPublic().getEncoded()
        );

        System.out.println("Claves JWT generadas correctamente.");
    }

    private static void guardar(
            Path archivo,
            String tipo,
            byte[] contenido
    ) throws Exception {

        String base64 = Base64.getMimeEncoder(
                64,
                new byte[]{'\n'}
        ).encodeToString(contenido);

        String pem = "-----BEGIN " + tipo + "-----\n"
                + base64
                + "\n-----END " + tipo + "-----\n";

        Files.writeString(
                archivo,
                pem,
                StandardCharsets.US_ASCII
        );
    }
}

